import React, { useRef, useEffect } from 'react'

const LEVEL_STYLES = {
  info:  'text-[var(--text-muted)]',
  warn:  'text-yellow-400',
  error: 'text-red-400',
}

const STATUS_BADGE = {
  idle:    { label: 'Idle',     color: 'bg-gray-500' },
  running: { label: 'Running',  color: 'bg-green-500 animate-pulse' },
  captcha: { label: 'CAPTCHA',  color: 'bg-yellow-500 animate-pulse' },
  done:    { label: 'Done',     color: 'bg-blue-500' },
  error:   { label: 'Error',    color: 'bg-red-500' },
}

export default function StatusConsole({ logs = [], status = 'idle', jobsFound = 0 }) {
  const bottomRef = useRef(null)
  const badge = STATUS_BADGE[status] || STATUS_BADGE.idle

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-2)]">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/60" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
            <div className="w-3 h-3 rounded-full bg-green-500/60" />
          </div>
          <span className="text-sm font-medium text-[var(--text-muted)] font-mono">console.log</span>
        </div>
        <div className="flex items-center gap-3">
          {jobsFound > 0 && (
            <span className="text-xs font-mono text-[var(--accent)]">
              {jobsFound} jobs found
            </span>
          )}
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${badge.color}`} />
            <span className="text-xs font-medium">{badge.label}</span>
          </div>
        </div>
      </div>

      {/* Log output */}
      <div className="h-64 overflow-y-auto p-4 space-y-1 font-mono text-xs">
        {logs.length === 0 ? (
          <p className="text-[var(--text-muted)] italic">Waiting for scraper to start...</p>
        ) : (
          logs.map((log, i) => (
            <div key={i} className={`flex gap-3 leading-relaxed ${LEVEL_STYLES[log.level] || LEVEL_STYLES.info}`}>
              <span className="text-[var(--border)] shrink-0">
                {new Date(log.time).toLocaleTimeString('en-US', { hour12: false })}
              </span>
              <span>{log.msg}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
