import { useState, useEffect } from 'react'

interface HeaderProps {
  activeTab: 'dashboard' | 'settings' | 'setup' | 'logs'
  onTabChange: (tab: 'dashboard' | 'settings' | 'setup' | 'logs') => void
  dnsRunning: boolean
  rtmpRunning: boolean
}

const tabs = [
  { id: 'dashboard' as const, label: 'Dashboard' },
  { id: 'settings' as const, label: 'Settings' },
  { id: 'setup' as const, label: 'Setup Guide' },
  { id: 'logs' as const, label: 'DNS Log' }
]

export default function Header({ activeTab, onTabChange, dnsRunning, rtmpRunning }: HeaderProps) {
  const [localIp, setLocalIp] = useState('...')

  useEffect(() => {
    window.api.network.getLocalIp().then(setLocalIp).catch(() => setLocalIp('unknown'))
  }, [])

  return (
    <header className="border-b border-gray-800 bg-gray-900/50">
      <div className="flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-twitch">EasyStream</h1>
          <span className="text-xs text-gray-500">|</span>
          <span className="text-xs text-gray-400">{localIp}</span>
        </div>
        <div className="flex items-center gap-4">
          <StatusDot label="DNS" active={dnsRunning} />
          <StatusDot label="RTMP" active={rtmpRunning} />
        </div>
      </div>
      <nav className="flex gap-1 px-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === tab.id
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  )
}

function StatusDot({ label, active }: { label: string; active: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={`h-2 w-2 rounded-full ${
          active ? 'bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.5)]' : 'bg-gray-600'
        }`}
      />
      <span className="text-xs text-gray-400">{label}</span>
    </div>
  )
}
