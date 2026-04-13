import React, { useState, useEffect } from 'react'
import api from '../api'

const ALL_CATEGORIES = {
  'Amazon-Specific': [
    'Amazon Marketplace Manager', 'Amazon Account Manager', 'Amazon Brand Manager',
    'Amazon PPC Specialist', 'Amazon Operations Manager', 'FBA Manager', 'Amazon Vendor Manager',
  ],
  'Marketplace General': [
    'Marketplace Specialist', 'Marketplace Manager', 'E-commerce Manager',
    'Ecommerce Operations', 'Marketplace Operations', 'Digital Marketplace',
  ],
  'Leadership Roles': [
    'Director of Ecommerce', 'VP Ecommerce', 'Head of Marketplace',
    'Director Amazon', 'Ecommerce Director',
  ],
  'Related Roles': [
    'DTC Manager', 'Shopify Manager', 'Retail Media Manager',
    'Catalog Manager', 'Listing Specialist', 'Channel Manager',
  ],
}

const ALL_KEYWORDS = Object.values(ALL_CATEGORIES).flat()

export default function SearchPanel({ onScrapeStart, scraperStatus }) {
  const [selectedKeywords, setSelectedKeywords] = useState(ALL_KEYWORDS)
  const [location, setLocation] = useState('United States')
  const [maxJobs, setMaxJobs] = useState(100)
  const [minDelay, setMinDelay] = useState(2)
  const [maxDelay, setMaxDelay] = useState(5)
  const [headless, setHeadless] = useState(true)
  const [captchaHandling, setCaptchaHandling] = useState(false)
  const [expanded, setExpanded] = useState({})

  const isRunning = scraperStatus === 'running' || scraperStatus === 'captcha'

  const toggleCategory = (cat) => {
    const catKws = ALL_CATEGORIES[cat]
    const allSelected = catKws.every(k => selectedKeywords.includes(k))
    if (allSelected) {
      setSelectedKeywords(prev => prev.filter(k => !catKws.includes(k)))
    } else {
      setSelectedKeywords(prev => [...new Set([...prev, ...catKws])])
    }
  }

  const toggleKeyword = (kw) => {
    setSelectedKeywords(prev =>
      prev.includes(kw) ? prev.filter(k => k !== kw) : [...prev, kw]
    )
  }

  const handleStart = async () => {
    if (selectedKeywords.length === 0) {
      alert('Select at least one keyword.')
      return
    }
    try {
      const res = await api.post('/scrape', {
        keywords: selectedKeywords,
        location,
        maxJobs,
        minDelay,
        maxDelay,
        headless,
        captchaHandling,
      })
      onScrapeStart(res.data.runId)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to start scraping.')
    }
  }

  const handleResolveCaptcha = async () => {
    try {
      await api.post('/captcha/resolve')
    } catch (err) {
      alert('Failed to resolve CAPTCHA signal.')
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-2 h-8 rounded-full bg-[var(--accent)]" />
        <h2 className="text-lg font-semibold tracking-tight">Search Controls</h2>
      </div>

      {/* CAPTCHA Alert */}
      {scraperStatus === 'captcha' && (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 flex items-center justify-between animate-pulse-slow">
          <div>
            <p className="text-yellow-400 font-semibold">🚨 CAPTCHA Detected</p>
            <p className="text-sm text-yellow-300/70 mt-1">Solve it in the browser window, then click Resume.</p>
          </div>
          <button
            onClick={handleResolveCaptcha}
            className="px-4 py-2 rounded-lg bg-yellow-500 text-black font-semibold text-sm hover:bg-yellow-400 transition-colors"
          >
            Resume
          </button>
        </div>
      )}

      {/* Location + Jobs Per Run */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-widest">Location</label>
          <input
            type="text"
            value={location}
            onChange={e => setLocation(e.target.value)}
            disabled={isRunning}
            className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors disabled:opacity-50"
            placeholder="e.g. United States, Remote"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-widest">Max Jobs</label>
          <select
            value={maxJobs}
            onChange={e => setMaxJobs(Number(e.target.value))}
            disabled={isRunning}
            className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {[50, 100, 500, 1000].map(n => (
              <option key={n} value={n}>{n} jobs</option>
            ))}
          </select>
        </div>
      </div>

      {/* Delay Range */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-widest">Min Delay (sec)</label>
          <input
            type="number"
            value={minDelay}
            min={1}
            max={30}
            onChange={e => setMinDelay(Number(e.target.value))}
            disabled={isRunning}
            className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-widest">Max Delay (sec)</label>
          <input
            type="number"
            value={maxDelay}
            min={1}
            max={60}
            onChange={e => setMaxDelay(Number(e.target.value))}
            disabled={isRunning}
            className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors disabled:opacity-50"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap gap-4">
        <Toggle
          label="Headless Mode"
          description="Run browser invisibly"
          value={headless}
          onChange={setHeadless}
          disabled={isRunning}
        />
        <Toggle
          label="CAPTCHA Handling"
          description="Pause & let you solve manually"
          value={captchaHandling}
          onChange={setCaptchaHandling}
          disabled={isRunning}
        />
      </div>

      {/* Keywords */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-widest">
            Keywords ({selectedKeywords.length}/{ALL_KEYWORDS.length})
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedKeywords(ALL_KEYWORDS)}
              className="text-xs text-[var(--accent)] hover:underline"
              disabled={isRunning}
            >All</button>
            <span className="text-[var(--text-muted)]">·</span>
            <button
              onClick={() => setSelectedKeywords([])}
              className="text-xs text-[var(--text-muted)] hover:underline"
              disabled={isRunning}
            >None</button>
          </div>
        </div>

        <div className="space-y-3">
          {Object.entries(ALL_CATEGORIES).map(([cat, kws]) => {
            const allSelected = kws.every(k => selectedKeywords.includes(k))
            const someSelected = kws.some(k => selectedKeywords.includes(k))
            const isOpen = expanded[cat]

            return (
              <div key={cat} className="rounded-xl border border-[var(--border)] overflow-hidden">
                <button
                  onClick={() => {
                    if (!isRunning) setExpanded(prev => ({ ...prev, [cat]: !prev[cat] }))
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 bg-[var(--surface-2)] hover:bg-[var(--dark-500)] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div
                      onClick={e => { e.stopPropagation(); if (!isRunning) toggleCategory(cat) }}
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center cursor-pointer transition-colors ${
                        allSelected
                          ? 'bg-[var(--accent)] border-[var(--accent)]'
                          : someSelected
                          ? 'border-[var(--accent)]'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      {allSelected && <span className="text-white text-[10px] leading-none">✓</span>}
                      {!allSelected && someSelected && <div className="w-2 h-0.5 bg-[var(--accent)]" />}
                    </div>
                    <span className="text-sm font-medium">{cat}</span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {kws.filter(k => selectedKeywords.includes(k)).length}/{kws.length}
                    </span>
                  </div>
                  <span className="text-[var(--text-muted)] text-sm">{isOpen ? '▲' : '▼'}</span>
                </button>

                {isOpen && (
                  <div className="px-4 py-3 flex flex-wrap gap-2 bg-[var(--surface)]">
                    {kws.map(kw => (
                      <button
                        key={kw}
                        onClick={() => !isRunning && toggleKeyword(kw)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                          selectedKeywords.includes(kw)
                            ? 'bg-[var(--accent)] text-white'
                            : 'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)] hover:border-[var(--accent)]'
                        } disabled:cursor-not-allowed`}
                        disabled={isRunning}
                      >
                        {kw}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleStart}
          disabled={isRunning || selectedKeywords.length === 0}
          className={`flex-1 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
            isRunning
              ? 'bg-[var(--surface-2)] text-[var(--text-muted)] cursor-not-allowed'
              : 'bg-[var(--accent)] text-white hover:opacity-90 glow-accent'
          }`}
        >
          {isRunning ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner /> {scraperStatus === 'captcha' ? 'Waiting for CAPTCHA...' : 'Scraping...'}
            </span>
          ) : (
            '⚡ Start Scraping'
          )}
        </button>

        {isRunning && (
          <button
            onClick={async () => {
              try {
                await api.post('/scrape/stop')
              } catch (err) {
                alert('Failed to stop scraper.')
              }
            }}
            className="px-6 py-3.5 rounded-xl font-semibold text-sm bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 transition-all duration-200"
          >
            🛑 Stop
          </button>
        )}
      </div>
    </div>
  )
}

function Toggle({ label, description, value, onChange, disabled }) {
  return (
    <div className="flex items-center gap-3 flex-1 min-w-[180px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-[var(--text-muted)]">{description}</p>
      </div>
      <button
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
        className={`ml-auto relative w-10 h-5 rounded-full transition-colors duration-200 ${
          value ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
            value ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </div>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}
