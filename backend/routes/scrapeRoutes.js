/**
 * API Routes
 * POST /scrape        — start a scraping run
 * GET  /status        — current scraper status + logs
 * GET  /jobs          — fetch stored jobs (with filters)
 * GET  /download/:runId — download CSV for a run
 * POST /captcha/resolve — signal CAPTCHA was solved manually
 * GET  /keywords      — return keyword list
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const IndeedScraper = require('../scraper/indeedScraper');
const { ALL_KEYWORDS, KEYWORD_CATEGORIES } = require('../scraper/keywords');
const { writeJobsToCSV, getCSVPath } = require('../scraper/csvExport');
const Job = require('../models/Job');

// ─── Global Scraper State ─────────────────────────────────────────────────────
let activeScraper = null;
let activeRunId = null;
let lastRunId = null;

// ─── GET /keywords ────────────────────────────────────────────────────────────
router.get('/keywords', (req, res) => {
  res.json({ categories: KEYWORD_CATEGORIES, all: ALL_KEYWORDS });
});

// ─── POST /scrape ─────────────────────────────────────────────────────────────
router.post('/scrape', async (req, res) => {
  if (activeScraper && activeScraper.status === 'running') {
    return res.status(409).json({ error: 'A scraping session is already running.' });
  }

  const {
    keywords = ALL_KEYWORDS,
    location = 'United States',
    maxJobs = 100,
    minDelay = 2,
    maxDelay = 5,
    headless = true,
    captchaHandling = false,
  } = req.body;

  const runId = uuidv4();
  activeRunId = runId;
  lastRunId = runId;

  // Initialize scraper
  activeScraper = new IndeedScraper({
    keywords,
    location,
    maxJobs: parseInt(maxJobs),
    minDelay: parseFloat(minDelay),
    maxDelay: parseFloat(maxDelay),
    headless,
    captchaHandling,
  });

  // Respond immediately — scraping runs in background
  res.json({ message: 'Scraping started.', runId });

  // Run scraper asynchronously
  (async () => {
    try {
      const jobs = await activeScraper.run(keywords, runId);

      // Deduplicate + save to MongoDB
      let savedCount = 0;
      for (const job of jobs) {
        try {
          await Job.findOneAndUpdate(
            { job_url: job.job_url },
            { $setOnInsert: job },
            { upsert: true, new: false }
          );
          savedCount++;
        } catch (err) {
          if (err.code !== 11000) {
            console.error('DB save error:', err.message);
          }
          // 11000 = duplicate key — skip silently
        }
      }

      activeScraper.log(`💾 Saved ${savedCount} jobs to MongoDB.`);

      // Generate CSV
      if (jobs.length > 0) {
        await writeJobsToCSV(jobs, runId);
        activeScraper.log(`📁 CSV exported for run ${runId}.`);
      }
    } catch (err) {
      if (activeScraper) {
        activeScraper.log(`Fatal async error: ${err.message}`, 'error');
        activeScraper.status = 'error';
      }
    }
  })();
});

// ─── POST /scrape/stop ────────────────────────────────────────────────────────
router.post('/scrape/stop', (req, res) => {
  if (!activeScraper || activeScraper.status === 'idle' || activeScraper.status === 'done' || activeScraper.status === 'stopped') {
    return res.status(400).json({ error: 'No active scraping session to stop.' });
  }

  activeScraper.stop();
  res.json({ message: 'Stop signal sent to scraper.' });
});

// ─── GET /status ──────────────────────────────────────────────────────────────
router.get('/status', (req, res) => {
  if (!activeScraper) {
    return res.json({ status: 'idle', logs: [], runId: null, jobsFound: 0 });
  }

  res.json({
    status: activeScraper.status,
    logs: activeScraper.logs.slice(-100), // last 100 log lines
    runId: activeRunId,
    jobsFound: activeScraper.jobs?.length || 0,
  });
});

// ─── POST /captcha/resolve ────────────────────────────────────────────────────
router.post('/captcha/resolve', (req, res) => {
  if (!activeScraper || activeScraper.status !== 'captcha') {
    return res.status(400).json({ error: 'No active CAPTCHA to resolve.' });
  }
  activeScraper.resolveCaptcha();
  res.json({ message: 'CAPTCHA marked as resolved. Resuming scraper.' });
});

// ─── GET /jobs ────────────────────────────────────────────────────────────────
router.get('/jobs', async (req, res) => {
  try {
    const { keyword, location, run_id, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (keyword) filter.keyword_match = { $regex: keyword, $options: 'i' };
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (run_id) filter.run_id = run_id;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [jobs, total] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Job.countDocuments(filter),
    ]);

    res.json({ jobs, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /download/:runId ─────────────────────────────────────────────────────
router.get('/download/:runId', (req, res) => {
  const { runId } = req.params;
  const csvPath = getCSVPath(runId);

  if (!fs.existsSync(csvPath)) {
    return res.status(404).json({ error: 'CSV not found for this run.' });
  }

  res.download(csvPath, `jobs_${runId}.csv`);
});

// ─── GET /runs ────────────────────────────────────────────────────────────────
router.get('/runs', async (req, res) => {
  try {
    const runs = await Job.distinct('run_id');
    res.json({ runs, lastRunId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
