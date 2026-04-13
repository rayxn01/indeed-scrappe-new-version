import React from 'react'

export default function StatsBar({ status, jobsFound, runId }) {
  const stats = [
    { label: 'Status', value: status || 'idle', highlight: status === 'running' || status === 'captcha' },
    { label: 'Jobs Found', value: jobsFound ?? 0, highlight: jobsFound > 0 },
    { label: 'Source', value: 'Indeed', highlight: false },
    { label: 'Run ID', value: runId ? runId.slice(0, 8) + '…' : '—', highlight: false },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map(({ label, value, highlight }) => (
        <div
          key={label}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
        >
          <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest mb-1">{label}</p>
          <p className={`text-lg font-semibold capitalize font-mono ${highlight ? 'text-[var(--accent)]' : ''}`}>
            {value}
          </p>
        </div>
      ))}
    </div>
  )
}
