# JobRadar — Ecommerce Job Scraper

A full-stack job scraping system that extracts ecommerce and Amazon-related roles from **Indeed**, with anti-detection, keyword filtering, MongoDB storage, CSV export, and a live React dashboard.

---

## 🗂️ Project Structure

```
job-scraper/
├── backend/
│   ├── server.js                  ← Express entry point
│   ├── package.json
│   ├── models/
│   │   └── Job.js                 ← MongoDB schema
│   ├── routes/
│   │   └── scrapeRoutes.js        ← API endpoints
│   └── scraper/
│       ├── indeedScraper.js       ← Playwright engine
│       ├── keywords.js            ← Keyword categories & matcher
│       └── csvExport.js           ← CSV writer utility
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx                ← Root component + polling
        ├── api.js                 ← Axios client
        ├── index.css
        └── components/
            ├── SearchPanel.jsx    ← Scraper controls UI
            ├── ResultsTable.jsx   ← Jobs table + filters
            ├── StatusConsole.jsx  ← Live log terminal
            └── StatsBar.jsx       ← Status metrics
```

---

## ⚙️ Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | Comes with Node.js |
| MongoDB | 6+ | https://www.mongodb.com/try/download/community |

---

## 🚀 Installation & Setup

### Step 1 — Clone / Extract the project

```bash
# If using git:
git clone <repo-url> job-scraper
cd job-scraper

# Or extract the zip and cd into the folder
```

---

### Step 2 — Start MongoDB locally

**macOS (Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Windows:**
```
Download the MSI installer from mongodb.com/try/download/community
Run the installer → it starts as a Windows service automatically
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get install -y mongodb
sudo systemctl start mongod
sudo systemctl enable mongod
```

**Verify MongoDB is running:**
```bash
mongosh
# Should open the MongoDB shell. Type `exit` to quit.
```

---

### Step 3 — Install Backend Dependencies

```bash
cd backend
npm install

# Install Playwright + download Chromium browser
npx playwright install chromium
```

---

### Step 4 — Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

### Step 5 — Run the Backend

```bash
# From the /backend directory:
npm run dev       # development (auto-restart on changes)
# OR
npm start         # production
```

You should see:
```
✅ MongoDB connected: mongodb://127.0.0.1:27017/job_scraper
🚀 Server running at http://localhost:3001
```

---

### Step 6 — Run the Frontend

Open a **new terminal tab/window**:

```bash
# From the /frontend directory:
npm run dev
```

You should see:
```
  VITE v4.x.x  ready in 300 ms
  ➜  Local:   http://localhost:5173/
```

Open **http://localhost:5173** in your browser.

---

## 🎮 How to Use

### Starting a Scrape

1. Open **http://localhost:5173**
2. In the **Search Controls** panel on the left:
   - Set your **Location** (e.g., `United States`, `Remote`, `New York`)
   - Choose **Max Jobs** (50, 100, 500, 1000)
   - Set **delay range** (2–5 sec recommended for anti-detection)
   - Toggle **Headless Mode** ON (invisible) or OFF (see the browser)
   - Toggle **CAPTCHA Handling** ON if you expect CAPTCHAs
   - Select/deselect **keyword categories** — expand each to fine-tune
3. Click **⚡ Start Scraping**

### Monitoring Progress

- The **Status Console** (bottom-left) shows live logs from the scraper
- The **Stats Bar** at the top shows current status, jobs found, and run ID
- When status turns **Done**, results appear automatically in the table

### Handling CAPTCHAs

If CAPTCHA Handling is enabled and a CAPTCHA is hit:
1. A yellow alert appears in the Search Controls panel
2. The browser window (if headful) shows the CAPTCHA page
3. Solve it manually in the browser
4. Click **Resume** in the dashboard
5. Scraping continues automatically

### Downloading Results

- In the **Results** table, click **↓ CSV**
- Make sure a Run ID is selected (it defaults to the last active run)
- A CSV file downloads automatically

### Filtering Results

- Use the filter inputs above the table to search by:
  - **Keyword match** (e.g., "Amazon", "Marketplace")
  - **Location** (e.g., "New York", "Remote")
  - **Run** — select from dropdown to see only one session's results

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/scrape` | Start a scraping run |
| `GET` | `/api/status` | Get scraper status + logs |
| `GET` | `/api/jobs` | Fetch stored jobs (with filters) |
| `GET` | `/api/download/:runId` | Download CSV for a run |
| `POST` | `/api/captcha/resolve` | Signal CAPTCHA was solved |
| `GET` | `/api/keywords` | Get keyword list |
| `GET` | `/api/runs` | List all run IDs |

### POST /api/scrape — Body Parameters

```json
{
  "keywords": ["Amazon Marketplace Manager", "FBA Manager"],
  "location": "United States",
  "maxJobs": 100,
  "minDelay": 2,
  "maxDelay": 5,
  "headless": true,
  "captchaHandling": false
}
```

### GET /api/jobs — Query Parameters

| Param | Description |
|-------|-------------|
| `keyword` | Filter by keyword match (partial, case-insensitive) |
| `location` | Filter by location |
| `run_id` | Filter by specific run |
| `page` | Page number (default: 1) |
| `limit` | Results per page (default: 50) |

---

## 🛡️ Anti-Detection Features

- **Random user agents** — rotates between 6 real browser UAs
- **Random delays** — configurable min/max seconds between requests
- **Human scroll simulation** — page is scrolled realistically before extracting
- **Stealth mode** — hides `navigator.webdriver` flag
- **Retry mechanism** — 3 retries on navigation failure
- **Realistic viewport + locale** — 1280×800, en-US, America/New_York

---

## 📦 Data Schema

Each scraped job is stored with:

| Field | Type | Description |
|-------|------|-------------|
| `job_title` | String | Full job title |
| `company_name` | String | Hiring company |
| `location` | String | Job location |
| `job_url` | String (unique) | Direct link to Indeed posting |
| `posted_date` | String | e.g. "3 days ago" |
| `source` | String | Always "Indeed" |
| `keyword_match` | String | e.g. "Amazon-Specific: FBA Manager" |
| `run_id` | String | UUID of the scraping session |
| `createdAt` | Date | Auto-set by MongoDB |

Duplicate URLs are automatically rejected (unique index on `job_url`).

---

## 🔧 Troubleshooting

**MongoDB not connecting:**
```bash
# Check if mongod is running:
sudo systemctl status mongod   # Linux
brew services list             # macOS
# Make sure port 27017 is not blocked by a firewall
```

**Playwright Chromium not installed:**
```bash
cd backend
npx playwright install chromium
```

**Indeed blocking requests immediately:**
- Increase `minDelay` to 5+ seconds
- Enable headful mode to see what's happening
- Try a VPN or different IP

**No jobs showing in table after scrape:**
- Check the Status Console for errors
- Verify MongoDB is running and connected
- The keywords may not match titles on Indeed — try broader terms

**Port already in use:**
```bash
# Kill process on port 3001:
lsof -ti:3001 | xargs kill    # macOS/Linux
netstat -ano | findstr :3001  # Windows → use Task Manager to kill PID
```

---

## 📝 Environment Variables (Optional)

Create a `.env` file in `/backend/`:

```env
PORT=3001
MONGO_URI=mongodb://127.0.0.1:27017/job_scraper
```

---

## 📄 License

MIT — for personal/research use only. Respect Indeed's Terms of Service.
