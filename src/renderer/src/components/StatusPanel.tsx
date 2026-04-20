import { useState } from 'react'
import type { AppSettings, StreamStatusPayload } from '../lib/types'

interface StatusPanelProps {
  settings: AppSettings | null
  dnsRunning: boolean
  rtmpRunning: boolean
  streamStatus: StreamStatusPayload | null
  onToggleDns: () => void
  onToggleRtmp: () => void
}

export default function StatusPanel({
  settings,
  dnsRunning,
  rtmpRunning,
  streamStatus,
  onToggleDns,
  onToggleRtmp
}: StatusPanelProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <ServiceCard
        title="DNS Server"
        running={dnsRunning}
        onToggle={onToggleDns}
        details={[
          { label: 'Port', value: String(settings?.dnsPort ?? 53) },
          { label: 'Upstream', value: settings?.upstreamDns ?? '8.8.8.8' },
          { label: 'Intercepted Domains', value: String(settings?.interceptDomains?.length ?? 0) }
        ]}
      />
      <ServiceCard
        title="RTMP Relay"
        running={rtmpRunning}
        onToggle={onToggleRtmp}
        details={[
          { label: 'Port', value: String(settings?.rtmpPort ?? 1935) },
          { label: 'Auto-Forward', value: settings?.autoForward ? 'On' : 'Off' }
        ]}
      />
      <div className="md:col-span-2">
        <StreamInfo status={streamStatus} />
      </div>
    </div>
  )
}

function ServiceCard({
  title,
  running,
  onToggle,
  details
}: {
  title: string
  running: boolean
  onToggle: () => void
  details: { label: string; value: string }[]
}) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
        <button
          onClick={onToggle}
          className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
            running
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30'
              : 'bg-twitch/20 text-twitch-light hover:bg-twitch/30 border border-twitch/30'
          }`}
        >
          {running ? 'Stop' : 'Start'}
        </button>
      </div>
      <div className="flex items-center gap-2 mb-4">
        <div
          className={`h-2.5 w-2.5 rounded-full ${
            running ? 'bg-green-400 animate-pulse' : 'bg-gray-600'
          }`}
        />
        <span className={`text-xs ${running ? 'text-green-400' : 'text-gray-500'}`}>
          {running ? 'Running' : 'Stopped'}
        </span>
      </div>
      <div className="space-y-2">
        {details.map((d) => (
          <div key={d.label} className="flex justify-between text-xs">
            <span className="text-gray-500">{d.label}</span>
            <span className="text-gray-300 font-mono">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function StreamInfo({ status }: { status: StreamStatusPayload | null }) {
  const [copied, setCopied] = useState(false)

  if (!status || status.status === 'ended') {
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
        <h3 className="text-sm font-semibold text-gray-200 mb-3">Stream</h3>
        <p className="text-sm text-gray-500">No active stream. Start both servers and begin streaming from your console.</p>
      </div>
    )
  }

  const isLive = status.status === 'live'
  const obsUrl = status.streamPath ? `rtmp://localhost:1935${status.streamPath}` : ''

  const copyUrl = () => {
    if (!obsUrl) return
    navigator.clipboard.writeText(obsUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className={`rounded-xl border p-5 ${
      isLive ? 'border-green-500/30 bg-green-500/5' : 'border-yellow-500/30 bg-yellow-500/5'
    }`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-200">Stream</h3>
        <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${
          isLive ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
        }`}>
          {isLive ? 'LIVE' : 'CONNECTING'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-4 mb-4">
        <Stat label="Bitrate" value={status.bitrate > 0 ? `${status.bitrate} kbps` : '---'} />
        <Stat label="Source" value={status.sourceIp ?? 'unknown'} />
        <Stat label="Received" value={formatBytes(status.bytesReceived ?? 0)} />
      </div>
      {obsUrl && (
        <div className="border-t border-gray-800 pt-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-gray-500">OBS Media Source URL</p>
            <button
              onClick={copyUrl}
              className="px-2 py-0.5 text-[10px] font-medium bg-twitch/20 hover:bg-twitch/30 text-twitch-light rounded border border-twitch/30 transition-colors"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <code className="block bg-gray-950/80 rounded px-3 py-2 text-xs text-twitch-light font-mono break-all">
            {obsUrl}
          </code>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className="text-sm font-mono text-gray-200">{value}</p>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`
}
