/**
 * CSV Export Utility
 * Generates a CSV file for a given list of jobs.
 */

const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');
const fs = require('fs');

const OUTPUT_DIR = path.join(__dirname, '..', 'exports');

// Ensure exports directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

/**
 * Write jobs array to a CSV file.
 * @param {Array} jobs - Array of job objects
 * @param {string} runId - Unique run identifier for filename
 * @returns {string} - Absolute path to generated CSV
 */
async function writeJobsToCSV(jobs, runId) {
  const filename = `jobs_${runId}.csv`;
  const filepath = path.join(OUTPUT_DIR, filename);

  const csvWriter = createObjectCsvWriter({
    path: filepath,
    header: [
      { id: 'job_title', title: 'Job Title' },
      { id: 'company_name', title: 'Company' },
      { id: 'location', title: 'Location' },
      { id: 'job_url', title: 'Job URL' },
      { id: 'posted_date', title: 'Posted Date' },
      { id: 'source', title: 'Source' },
      { id: 'keyword_match', title: 'Keyword Match' },
      { id: 'run_id', title: 'Run ID' },
    ],
  });

  await csvWriter.writeRecords(jobs);
  return filepath;
}

/**
 * Get the latest CSV file path for a given runId.
 */
function getCSVPath(runId) {
  return path.join(OUTPUT_DIR, `jobs_${runId}.csv`);
}

/**
 * List all CSV files in exports directory.
 */
function listCSVFiles() {
  return fs
    .readdirSync(OUTPUT_DIR)
    .filter((f) => f.endsWith('.csv'))
    .map((f) => ({
      filename: f,
      path: path.join(OUTPUT_DIR, f),
      created: fs.statSync(path.join(OUTPUT_DIR, f)).mtime,
    }))
    .sort((a, b) => b.created - a.created);
}

module.exports = { writeJobsToCSV, getCSVPath, listCSVFiles };
