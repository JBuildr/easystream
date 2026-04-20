import { useState, useEffect } from 'react'

export default function SetupGuide() {
  const [localIp, setLocalIp] = useState('loading...')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    window.api.network.getLocalIp().then(setLocalIp).catch(() => setLocalIp('unknown'))
  }, [])

  const copyIp = () => {
    navigator.clipboard.writeText(localIp).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-xl border border-twitch/30 bg-twitch/5 p-5">
        <h3 className="text-sm font-semibold text-twitch-light mb-2">Your PC's IP Address</h3>
        <div className="flex items-center gap-3">
          <code className="text-2xl font-mono text-white">{localIp}</code>
          <button
            onClick={copyIp}
            className="px-3 py-1 text-xs font-medium bg-twitch/20 hover:bg-twitch/30 text-twitch-light rounded-lg transition-colors border border-twitch/30"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">Use this IP as the DNS server on your console</p>
      </div>

      <Step
        number={1}
        title="Start EasyStream Services"
        content="Go to the Dashboard tab and start both the DNS Server and RTMP Relay. Both status indicators should show green."
      />

      <Step
        number={2}
        title="Configure Console DNS"
        content=""
      >
        <div className="space-y-3">
          <ConsoleInstructions
            name="PlayStation 5"
            steps={[
              'Go to Settings > Network > Settings > Set Up Internet Connection',
              'Select your connection (Wi-Fi or LAN)',
              'Choose "Custom" setup',
              `Set Primary DNS to: ${localIp}`,
              'Set Secondary DNS to: 8.8.8.8',
              'Leave all other settings as default'
            ]}
          />
          <ConsoleInstructions
            name="Xbox Series X|S"
            steps={[
              'Go to Settings > General > Network Settings',
              'Select "Advanced Settings"',
              'Select "DNS settings" > Manual',
              `Set Primary DNS to: ${localIp}`,
              'Set Secondary DNS to: 8.8.8.8'
            ]}
          />
          <ConsoleInstructions
            name="Nintendo Switch"
            steps={[
              'Go to System Settings > Internet > Internet Settings',
              'Select your network > Change Settings',
              `Set DNS Settings to Manual, Primary DNS: ${localIp}`,
              'Set Secondary DNS to: 8.8.8.8',
              'Save and reconnect'
            ]}
          />
        </div>
      </Step>

      <Step
        number={3}
        title="Set Up OBS"
        content=""
      >
        <div className="text-sm text-gray-300 space-y-2">
          <p>Add a <strong>Media Source</strong> in OBS with these settings:</p>
          <div className="bg-gray-950 rounded-lg p-3 font-mono text-xs space-y-1">
            <p><span className="text-gray-500">Uncheck:</span> <span className="text-gray-300">Local File</span></p>
            <p><span className="text-gray-500">Input:</span> <span className="text-twitch-light">rtmp://localhost/live/console</span></p>
            <p><span className="text-gray-500">Input Format:</span> <span className="text-gray-300">rtmp</span></p>
            <p><span className="text-gray-500">Reconnect Delay:</span> <span className="text-gray-300">2s</span></p>
          </div>
          <p className="text-gray-400 text-xs">Add your overlays, banners, and alerts on top of this source. Then set up your OBS stream output to Twitch with your stream key as normal.</p>
        </div>
      </Step>

      <Step
        number={4}
        title="Start Streaming"
        content="Start your stream from your console as you normally would. The console will connect to EasyStream (thinking it's Twitch). OBS will capture the stream, and you can then stream from OBS to Twitch with all your overlays."
      />
    </div>
  )
}

function Step({ number, title, content, children }: { number: number; title: string; content: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-twitch/20 flex items-center justify-center">
          <span className="text-sm font-bold text-twitch-light">{number}</span>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-200 mb-2">{title}</h3>
          {content && <p className="text-sm text-gray-400">{content}</p>}
          {children}
        </div>
      </div>
    </div>
  )
}

function ConsoleInstructions({ name, steps }: { name: string; steps: string[] }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-gray-700 rounded-lg">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-300 hover:text-white transition-colors"
      >
        <span className="font-medium">{name}</span>
        <span className="text-gray-500 text-xs">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && (
        <ol className="px-3 pb-3 space-y-1">
          {steps.map((step, i) => (
            <li key={i} className="text-xs text-gray-400 flex gap-2">
              <span className="text-gray-600 flex-shrink-0">{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
