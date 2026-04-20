import { useState, useEffect, useCallback } from 'react'
import Header from './components/Header'
import StatusPanel from './components/StatusPanel'
import StreamStats from './components/StreamStats'
import SettingsPanel from './components/SettingsPanel'
import SetupGuide from './components/SetupGuide'
import DnsLog from './components/DnsLog'
import { useIpcEvent } from './hooks/useIpc'
import { useStreamStatus } from './hooks/useStreamStatus'
import { IPC_CHANNELS } from './lib/constants'
import type { AppSettings, DnsQueryPayload, ErrorPayload, StreamStatusPayload } from './lib/types'

const MAX_DNS_ENTRIES = 200

type Tab = 'dashboard' | 'settings' | 'setup' | 'logs'

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard')
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [dnsRunning, setDnsRunning] = useState(false)
  const [rtmpRunning, setRtmpRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dnsEntries, setDnsEntries] = useState<DnsQueryPayload[]>([])
  const stream = useStreamStatus()

  useEffect(() => {
    window.api.settings.load().then((loaded) => {
      if (loaded) setSettings(loaded)
    })
  }, [])

  const handleError = useCallback((payload: ErrorPayload) => {
    setError(payload.message)
    setTimeout(() => setError(null), 5000)
  }, [])

  const handleDnsQuery = useCallback((payload: DnsQueryPayload) => {
    setDnsEntries((prev) => {
      const next = [...prev, payload]
      return next.length > MAX_DNS_ENTRIES ? next.slice(-MAX_DNS_ENTRIES) : next
    })
  }, [])

  useIpcEvent<ErrorPayload>(IPC_CHANNELS.ERROR, handleError)
  useIpcEvent<DnsQueryPayload>(IPC_CHANNELS.DNS_QUERY, handleDnsQuery)

  const toggleDns = async () => {
    if (dnsRunning) {
      await window.api.dns.stop()
      setDnsRunning(false)
    } else {
      const result = await window.api.dns.start()
      setDnsRunning(result.success)
    }
  }

  const toggleRtmp = async () => {
    if (rtmpRunning) {
      await window.api.rtmp.stop()
      setRtmpRunning(false)
    } else {
      const result = await window.api.rtmp.start()
      setRtmpRunning(result.success)
    }
  }

  const reloadSettings = () => {
    window.api.settings.load().then((loaded) => {
      if (loaded) setSettings(loaded)
    })
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dnsRunning={dnsRunning}
        rtmpRunning={rtmpRunning}
      />

      {error && (
        <div className="mx-6 mt-3 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400/60 hover:text-red-400">x</button>
        </div>
      )}

      <main className="flex-1 p-6 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <div className="space-y-4">
            <StatusPanel
              settings={settings}
              dnsRunning={dnsRunning}
              rtmpRunning={rtmpRunning}
              streamStatus={stream.status !== 'offline' ? stream as StreamStatusPayload : null}
              onToggleDns={toggleDns}
              onToggleRtmp={toggleRtmp}
            />
            <StreamStats streamStatus={stream.status !== 'offline' ? stream as StreamStatusPayload : null} />
          </div>
        )}
        {activeTab === 'settings' && <SettingsPanel onSaved={reloadSettings} />}
        {activeTab === 'setup' && <SetupGuide />}
        {activeTab === 'logs' && <DnsLog entries={dnsEntries} onClear={() => setDnsEntries([])} />}
      </main>
    </div>
  )
}

export default App
