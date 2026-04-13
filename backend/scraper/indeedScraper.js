/**
 * Indeed Job Scraper — Playwright Engine
 * Handles scraping, anti-detection, CAPTCHA detection, and filtering.
 */

const { chromium } = require('playwright');
const { matchKeyword } = require('./keywords');

// ─── User Agent Pool ──────────────────────────────────────────────────────────
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36 Edg/118.0.2088.76',
];

function randomAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDelay(minSec, maxSec) {
  const ms = (Math.random() * (maxSec - minSec) + minSec) * 1000;
  return sleep(ms);
}

// ─── Main Scraper Class ───────────────────────────────────────────────────────
class IndeedScraper {
  constructor(options = {}) {
    this.options = {
      headless: options.headless !== undefined ? options.headless : true,
      minDelay: options.minDelay || 2,
      maxDelay: options.maxDelay || 5,
      maxJobs: options.maxJobs || 100,
      location: options.location || 'United States',
      keywords: options.keywords || [],
      captchaHandling: options.captchaHandling || false,
    };

    this.browser = null;
    this.page = null;
    this.jobs = [];
    this.status = 'idle'; // idle | running | captcha | done | error
    this.logs = [];
    this.captchaResolvePending = false;
  }

  log(msg, level = 'info') {
    const entry = { time: new Date().toISOString(), msg, level };
    this.logs.push(entry);
    console.log(`[${level.toUpperCase()}] ${msg}`);
  }

  async launch() {
    this.log('Launching Chromium browser...');
    this.browser = await chromium.launch({
      headless: this.options.headless,
      args: [
        '--no-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--disable-infobars',
      ],
    });

    const context = await this.browser.newContext({
      userAgent: randomAgent(),
      viewport: { width: 1280, height: 800 },
      locale: 'en-US',
      timezoneId: 'America/New_York',
      extraHTTPHeaders: {
        'Accept-Language': 'en-US,en;q=0.9',
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      },
    });

    // Stealth: hide webdriver flag
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    });

    this.page = await context.newPage();
    this.log('Browser launched.');
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  async checkCaptcha() {
    const url = this.page.url();
    const title = await this.page.title();

    const isCaptcha =
      url.includes('challenge') ||
      url.includes('captcha') ||
      title.toLowerCase().includes('just a moment') ||
      title.toLowerCase().includes('robot') ||
      title.toLowerCase().includes('verify you are human') ||
      title.toLowerCase().includes('attention required') ||
      title.toLowerCase().includes('security') ||
      (await this.page.$('iframe[src*="recaptcha"]')) !== null ||
      (await this.page.$('#challenge-form')) !== null ||
      (await this.page.$('.cf-browser-verification')) !== null ||
      (await this.page.$('#turnstile-wrapper')) !== null;

    return isCaptcha;
  }

  async handleCaptcha() {
    this.log('🚨 CAPTCHA detected! Pausing scraper...', 'warn');
    this.status = 'captcha';
    this.captchaResolvePending = true;

    // Wait until frontend calls resolveCaptcha()
    while (this.captchaResolvePending && this.status !== 'stopped') {
      await sleep(2000);
    }

    this.log('✅ CAPTCHA resolved. Resuming...', 'info');
    this.status = 'running';
  }

  resolveCaptcha() {
    this.captchaResolvePending = false;
  }

  stop() {
    this.log('🛑 Stop command received. Halting scraper...', 'warn');
    this.status = 'stopped';
    if (this.captchaResolvePending) {
      this.captchaResolvePending = false;
    }
  }

  async autoSolveCloudflare() {
    this.log('🤖 Attempting to auto-click Cloudflare Turnstile...', 'info');
    try {
      const frame = this.page.frameLocator('iframe[src*="cloudflare"], iframe[src*="challenges"]').first();
      // Wait for challenge frame to appear
      await frame.locator('body').waitFor({ state: 'visible', timeout: 5000 });
      
      // Move mouse and hover slightly
      await frame.locator('body').hover();
      await sleep(1000);
      
      // Attempt to click the checkbox specifically, or fallback to the general body area
      try {
        await frame.locator('input[type="checkbox"], .mark, .cb-c').first().click({ timeout: 2000, delay: 150 });
      } catch (e) {
        await frame.locator('body').click({ delay: 150, position: { x: 30, y: 30 } });
      }
      
      this.log('Click simulated! Waiting 12 seconds for page to transition...', 'info');
      await sleep(12000);
      return true;
    } catch (e) {
      this.log('Auto-solve click failed or challenge not clickable.', 'warn');
      return false;
    }
  }

  async humanScroll(page) {
    // Simulate human-like scrolling
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let scrollY = 0;
        const interval = setInterval(() => {
          window.scrollBy(0, Math.floor(Math.random() * 100 + 50));
          scrollY += 150;
          if (scrollY >= document.body.scrollHeight * 0.8) {
            clearInterval(interval);
            resolve();
          }
        }, 200);
      });
    });
  }

  async scrapeKeyword(keyword) {
    const query = encodeURIComponent(keyword);
    const location = encodeURIComponent(this.options.location);

    let start = 0;
    const limit = 10; // Indeed shows ~10 jobs per page
    let collectedForKeyword = 0;

    while (
      this.jobs.length < this.options.maxJobs &&
      collectedForKeyword < 50 // max 50 per keyword
    ) {
      if (this.status === 'stopped' || this.status === 'error') break;

      const url = `https://www.indeed.com/jobs?q=${query}&l=${location}&start=${start}&fromage=30`;
      this.log(`Navigating: ${url}`);

      let retries = 0;
      let loaded = false;

      while (retries < 3 && !loaded) {
        try {
          await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
          loaded = true;
          
          this.log('Letting page settle for 6 seconds (Cloudflare buffer)...');
          await sleep(6000);
        } catch (e) {
          retries++;
          this.log(`Navigation failed (attempt ${retries}): ${e.message}`, 'warn');
          await sleep(3000);
        }
      }

      if (!loaded) {
        this.log(`Skipping URL after 3 failed attempts.`, 'error');
        break;
      }

      // CAPTCHA check
      if (await this.checkCaptcha()) {
        const autoSolved = await this.autoSolveCloudflare();
        if (autoSolved && !(await this.checkCaptcha())) {
          this.log('Cloudflare auto-bypassed successfully!', 'info');
        } else if (this.options.captchaHandling) {
          await this.handleCaptcha();
          this.log('CAPTCHA resolved, proceeding with current page...', 'info');
          // Let it fall through instead of continue
        } else {
          this.log('CAPTCHA hit but handling disabled. Stopping keyword.', 'warn');
          break;
        }
      }

      await randomDelay(1, 2);
      await this.humanScroll(this.page);

      // Extract job cards
      let jobCards = await this.extractJobsFromPage();

      // Double check for late-loading captchas (like Cloudflare turnstile)
      if (jobCards.length === 0 && await this.checkCaptcha()) {
        const autoSolved = await this.autoSolveCloudflare();
        if (!autoSolved || (await this.checkCaptcha())) {
          if (this.options.captchaHandling) {
            await this.handleCaptcha();
          } else {
            this.log('CAPTCHA hit but handling disabled. Stopping keyword.', 'warn');
            break;
          }
        }
        // The page was manually or auto solved, re-extract the jobs
        jobCards = await this.extractJobsFromPage();
      }

      if (jobCards.length === 0) {
        this.log(`No more jobs found for keyword: "${keyword}"`);
        break;
      }

      for (const job of jobCards) {
        const match = matchKeyword(job.job_title, '');
        if (match) {
          job.keyword_match = match;
          this.jobs.push(job);
          collectedForKeyword++;
          this.log(`✅ Matched: "${job.job_title}" @ ${job.company_name}`);
        } else {
          this.log(`⛔ Skipped: "${job.job_title}" — no match`);
        }

        if (this.jobs.length >= this.options.maxJobs) break;
      }

      start += limit;
      await randomDelay(this.options.minDelay, this.options.maxDelay);
    }
  }

  async extractJobsFromPage() {
    try {
      // Wait for job cards to appear
      await this.page.waitForSelector('[data-jk], .job_seen_beacon, .tapItem', {
        timeout: 10000,
      });
    } catch {
      this.log('Job cards not found on page.', 'warn');
      return [];
    }

    const jobs = await this.page.evaluate(() => {
      const cards = document.querySelectorAll('[data-jk]');
      const results = [];

      cards.forEach((card) => {
        try {
          const titleEl = card.querySelector('[data-testid="jobTitle"] span, h2.jobTitle span, .jobTitle a span');
          const companyEl = card.querySelector('[data-testid="company-name"], .companyName, [class*="companyName"]');
          const locationEl = card.querySelector('[data-testid="text-location"], .companyLocation, [class*="companyLocation"]');
          const dateEl = card.querySelector('[data-testid="myJobsStateDate"], .date, [class*="date"]');
          const linkEl = card.querySelector('a[data-jk], a[id^="job_"], h2.jobTitle a');

          const jobKey = card.getAttribute('data-jk') || '';
          const href = linkEl ? linkEl.getAttribute('href') : '';
          const fullUrl = href
            ? href.startsWith('http')
              ? href
              : `https://www.indeed.com${href}`
            : jobKey
            ? `https://www.indeed.com/viewjob?jk=${jobKey}`
            : null;

          if (!fullUrl || !titleEl) return;

          results.push({
            job_title: titleEl.innerText.trim(),
            company_name: companyEl ? companyEl.innerText.trim() : 'Unknown',
            location: locationEl ? locationEl.innerText.trim() : 'Not specified',
            job_url: fullUrl,
            posted_date: dateEl ? dateEl.innerText.trim() : 'Unknown',
            source: 'Indeed',
          });
        } catch (_) {}
      });

      return results;
    });

    return jobs;
  }

  async run(keywords, runId) {
    this.status = 'running';
    this.jobs = [];
    this.logs = [];

    try {
      await this.launch();

      for (const keyword of keywords) {
        if (this.status === 'error' || this.status === 'stopped') break;
        this.log(`🔍 Scraping keyword: "${keyword}"`);
        await this.scrapeKeyword(keyword);
        this.log(`Collected so far: ${this.jobs.length} jobs`);
        if (this.jobs.length >= this.options.maxJobs) break;
        await randomDelay(this.options.minDelay, this.options.maxDelay);
      }

      // Attach runId
      this.jobs = this.jobs.map((j) => ({ ...j, run_id: runId }));

      this.status = 'done';
      this.log(`✅ Scraping complete. Total jobs found: ${this.jobs.length}`);
    } catch (err) {
      this.status = 'error';
      this.log(`❌ Fatal error: ${err.message}`, 'error');
    } finally {
      await this.close();
    }

    return this.jobs;
  }
}

module.exports = IndeedScraper;
