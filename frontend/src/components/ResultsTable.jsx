import React, { useState, useEffect, useCallback } from 'react'
import api from '../api'

export default function ResultsTable({ runId, refreshTrigger }) {
  const [jobs, setJobs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  // Filters
  const [filterKeyword, setFilterKeyword] = useState('')
  const [filterLocation, setFilterLocation] = useState('')
  const [filterRunId, setFilterRunId] = useState('')
  const [runs, setRuns] = useState([])

  const limit = 20

  const fetchJobs = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, limit }
      if (filterKeyword) params.keyword = filterKeyword
      if (filterLocation) params.location = filterLocation
      if (filterRunId) params.run_id = filterRunId

      const res = await api.get('/jobs', { params })
      setJobs(res.data.jobs)
      setTotal(res.data.total)
    } catch (err) {
      console.error('Failed to fetch jobs', err)
    } finally {
      setLoading(false)
    }
  }, [page, filterKeyword, filterLocation, filterRunId, refreshTrigger])

  const fetchRuns = async () => {
    try {
      const res = await api.get('/runs')
      setRuns(res.data.runs || [])
    } catch (_) {}
  }

  useEffect(() => { fetchJobs() }, [fetchJobs])
  useEffect(() => { fetchRuns() }, [refreshTrigger])

  const handleDownload = () => {
    if (!runId && !filterRunId) {
      alert('Please select a run to download its CSV.')
      return
    }
    const target = filterRunId || runId
    window.open(`/api/download/${target}`, '_blank')
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-2 h-8 rounded-full bg-[var(--accent)]" />
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Results</h2>
            <p className="text-xs text-[var(--text-muted)]">{total.toLocaleString()} jobs total</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchJobs}
            className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-sm hover:border-[var(--accent)] transition-colors"
          >
            ↻ Refresh
          </button>
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            ↓ CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--surface-2)] flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Filter by keyword..."
          value={filterKeyword}
          onChange={e => { setFilterKeyword(e.target.value); setPage(1) }}
          className="flex-1 min-w-[150px] bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
        <input
          type="text"
          placeholder="Filter by location..."
          value={filterLocation}
          onChange={e => { setFilterLocation(e.target.value); setPage(1) }}
          className="flex-1 min-w-[150px] bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
        <select
          value={filterRunId}
          onChange={e => { setFilterRunId(e.target.value); setPage(1) }}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
        >
          <option value="">All Runs</option>
          {runs.map(r => (
            <option key={r} value={r}>{r.slice(0, 8)}...</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-[var(--text-muted)]">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm">No jobs found. Start a scraping session.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left">
                {['Job Title', 'Company', 'Location', 'Keyword Match', 'Posted', 'Link'].map(h => (
                  <th key={h} className="px-4 py-3 text-xs font-medium text-[var(--text-muted)] uppercase tracking-widest whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map((job, i) => (
                <tr
                  key={job._id}
                  className={`border-b border-[var(--border)]/50 hover:bg-[var(--surface-2)] transition-colors ${
                    i % 2 === 0 ? '' : 'bg-[var(--surface-2)]/30'
                  }`}
                >
                  <td className="px-4 py-3 font-medium max-w-[220px] truncate" title={job.job_title}>
                    {job.job_title}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)] max-w-[160px] truncate" title={job.company_name}>
                    {job.company_name}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)] max-w-[140px] truncate" title={job.location}>
                    {job.location}
                  </td>
                  <td className="px-4 py-3">
                    <KeywordBadge match={job.keyword_match} />
                  </td>
                  <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap font-mono text-xs">
                    {job.posted_date}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={job.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent)] hover:underline text-xs"
                    >
                      View ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--border)]">
          <p className="text-xs text-[var(--text-muted)]">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 rounded-lg border border-[var(--border)] text-sm disabled:opacity-40 hover:border-[var(--accent)] transition-colors"
            >
              ‹ Prev
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 rounded-lg border border-[var(--border)] text-sm disabled:opacity-40 hover:border-[var(--accent)] transition-colors"
            >
              Next ›
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const CATEGORY_COLORS = {
  'Amazon-Specific':    'bg-orange-500/10 text-orange-400 border-orange-500/20',
  'Marketplace General':'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'Leadership Roles':   'bg-purple-500/10 text-purple-400 border-purple-500/20',
  'Related Roles':      'bg-green-500/10 text-green-400 border-green-500/20',
}

function KeywordBadge({ match }) {
  if (!match) return <span className="text-[var(--text-muted)] text-xs">—</span>
  const [cat] = match.split(': ')
  const colorClass = CATEGORY_COLORS[cat] || 'bg-gray-500/10 text-gray-400 border-gray-500/20'
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs border ${colorClass} max-w-[200px] truncate`} title={match}>
      {match}
    </span>
  )
}
