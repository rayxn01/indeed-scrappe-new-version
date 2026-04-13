const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    job_title: { type: String, required: true, trim: true },
    company_name: { type: String, trim: true, default: 'Unknown' },
    location: { type: String, trim: true, default: 'Not specified' },
    job_url: { type: String, required: true, unique: true, trim: true },
    posted_date: { type: String, default: 'Unknown' },
    source: { type: String, default: 'Indeed' },
    keyword_match: { type: String, required: true },
    run_id: { type: String, required: true }, // which scraping session
  },
  { timestamps: true }
);

// Index for fast dedup lookup
jobSchema.index({ job_url: 1 }, { unique: true });

module.exports = mongoose.model('Job', jobSchema);
