import React, { useState, useEffect, useRef } from 'react'
import SearchPanel from './components/SearchPanel'
import ResultsTable from './components/ResultsTable'
import StatusConsole from './components/StatusConsole'
import StatsBar from './components/StatsBar'
import api from './api'

const POLL_INTERVAL = 3000 // ms

export default function App() {
  const [scraperStatus, setScraperStatus] = useState('idle')
  const [logs, setLogs] = useState([])
  const [jobsFound, setJobsFound] = useState(0)
  const [runId, setRunId] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const pollRef = useRef(null)

  // Poll /status while scraper is active
  const startPolling = () => {
    if (pollRef.current) return
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get('/status')
        const { status, logs: newLogs, jobsFound: found } = res.data
        setScraperStatus(status)
        setLogs(newLogs || [])
        setJobsFound(found || 0)

        if (status === 'done' || status === 'error') {
          stopPolling()
          // Trigger results table refresh
          setRefreshTrigger(t => t + 1)
        }
      } catch (err) {
        console.error('Polling error:', err)
      }
    }, POLL_INTERVAL)
  }

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  const handleScrapeStart = (newRunId) => {
    setRunId(newRunId)
    setLogs([])
    setJobsFound(0)
    setScraperStatus('running')
    startPolling()
  }

  // Cleanup on unmount
  useEffect(() => () => stopPolling(), [])

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {/* Top nav */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-50 backdrop-blur-sm">
        <div className="max-w-screen-xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white font-bold text-sm">
              J
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight">JobRadar</span>
              <span className="ml-2 text-xs text-[var(--text-muted)] font-mono">v1.0</span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
            <span className="hidden sm:block">Ecommerce · Amazon · Marketplace</span>
            <div className="flex items-center gap-1.5">
              <div
                className={`w-2 h-2 rounded-full ${
                  scraperStatus === 'running' || scraperStatus === 'captcha'
                    ? 'bg-green-500 animate-pulse'
                    : scraperStatus === 'done'
                    ? 'bg-blue-500'
                    : scraperStatus === 'error'
                    ? 'bg-red-500'
                    : 'bg-gray-500'
                }`}
              />
              <span className="capitalize font-medium">{scraperStatus}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        {/* Page title */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Job Scraper{' '}
            <span className="text-[var(--accent)]">Dashboard</span>
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Scrape ecommerce & Amazon-related jobs from Indeed with anti-detection and keyword filtering.
          </p>
        </div>

        {/* Stats */}
        <StatsBar status={scraperStatus} jobsFound={jobsFound} runId={runId} />

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
          {/* Left: Controls */}
          <div className="space-y-4">
            <SearchPanel onScrapeStart={handleScrapeStart} scraperStatus={scraperStatus} />
            <StatusConsole logs={logs} status={scraperStatus} jobsFound={jobsFound} />
          </div>

          {/* Right: Results */}
          <div>
            <ResultsTable runId={runId} refreshTrigger={refreshTrigger} />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] mt-12 py-6 text-center text-xs text-[var(--text-muted)]">
        JobRadar — Built with Playwright · Node.js · React · MongoDB
      </footer>
    </div>
  )
}
