import { useState, useRef, useEffect } from 'react'
import type { DnsQueryPayload } from '../lib/types'

interface DnsLogProps {
  entries: DnsQueryPayload[]
  onClear: () => void
}

export default function DnsLog({ entries, onClear }: DnsLogProps) {
  const [filter, setFilter] = useState<'all' | 'intercepted' | 'forwarded'>('all')
  const [search, setSearch] = useState('')
  const logRef = useRef<HTMLDivElement>(null)
  const autoScroll = useRef(true)

  useEffect(() => {
    if (autoScroll.current && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [entries])

  const handleScroll = () => {
    if (!logRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = logRef.current
    autoScroll.current = scrollHeight - scrollTop - clientHeight < 50
  }

  const filtered = entries.filter((e) => {
    if (filter === 'intercepted' && !e.intercepted) return false
    if (filter === 'forwarded' && e.intercepted) return false
    if (search && !e.domain.includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="flex flex-col h-[calc(100vh-160px)]">
      <div className="flex items-center gap-3 mb-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter domains..."
          className="input-field flex-1 text-xs"
        />
        <div className="flex gap-1">
          {(['all', 'intercepted', 'forwarded'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filter === f
                  ? 'bg-twitch/20 text-twitch-light border border-twitch/30'
                  : 'bg-gray-800 text-gray-400 hover:text-gray-200 border border-gray-700'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <button
          onClick={onClear}
          className="px-3 py-1.5 text-xs font-medium bg-gray-800 text-gray-400 hover:text-gray-200 rounded-lg transition-colors border border-gray-700"
        >
          Clear
        </button>
        <span className="text-xs text-gray-500">{filtered.length} queries</span>
      </div>

      <div
        ref={logRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto rounded-xl border border-gray-800 bg-gray-950/80"
      >
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-gray-900 border-b border-gray-800">
            <tr>
              <th className="text-left px-3 py-2 text-gray-500 font-medium">Time</th>
              <th className="text-left px-3 py-2 text-gray-500 font-medium">Domain</th>
              <th className="text-left px-3 py-2 text-gray-500 font-medium">Resolved To</th>
              <th className="text-left px-3 py-2 text-gray-500 font-medium">Type</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-gray-600">
                  {entries.length === 0 ? 'No DNS queries yet. Start the DNS server and configure your console.' : 'No matching queries.'}
                </td>
              </tr>
            ) : (
              filtered.map((entry, i) => (
                <tr
                  key={i}
                  className={`border-b border-gray-800/50 ${
                    entry.intercepted ? 'bg-twitch/5' : ''
                  }`}
                >
                  <td className="px-3 py-1.5 text-gray-500 font-mono">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="px-3 py-1.5 text-gray-300 font-mono">{entry.domain}</td>
                  <td className="px-3 py-1.5 text-gray-400 font-mono">{entry.resolved}</td>
                  <td className="px-3 py-1.5">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      entry.intercepted
                        ? 'bg-twitch/20 text-twitch-light'
                        : 'bg-gray-800 text-gray-500'
                    }`}>
                      {entry.intercepted ? 'INTERCEPTED' : 'FORWARDED'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
