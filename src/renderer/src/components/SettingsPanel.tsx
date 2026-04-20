import { useState, useEffect } from 'react'
import type { AppSettings } from '../lib/types'
import { DEFAULT_SETTINGS, DEFAULT_TWITCH_INTERCEPT_DOMAINS } from '../lib/constants'

interface SettingsPanelProps {
  onSaved: () => void
}

export default function SettingsPanel({ onSaved }: SettingsPanelProps) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [newDomain, setNewDomain] = useState('')

  useEffect(() => {
    window.api.settings.load().then((loaded) => {
      if (loaded) setSettings(loaded)
    })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const result = await window.api.settings.save(settings)
      if (result.success) {
        setMessage({ type: 'success', text: 'Settings saved' })
        onSaved()
      } else {
        setMessage({ type: 'error', text: 'Failed to save settings' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Error saving settings' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleReset = () => {
    setSettings({ ...DEFAULT_SETTINGS })
    setMessage({ type: 'success', text: 'Reset to defaults (save to apply)' })
  }

  const addDomain = () => {
    const domain = newDomain.trim().toLowerCase()
    if (domain && !settings.interceptDomains.includes(domain)) {
      setSettings({ ...settings, interceptDomains: [...settings.interceptDomains, domain] })
      setNewDomain('')
    }
  }

  const removeDomain = (domain: string) => {
    setSettings({
      ...settings,
      interceptDomains: settings.interceptDomains.filter((d) => d !== domain)
    })
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Section title="Network">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Local IP">
            <input
              type="text"
              value={settings.localIp}
              onChange={(e) => setSettings({ ...settings, localIp: e.target.value })}
              className="input-field"
              placeholder="Auto-detected"
            />
          </Field>
          <Field label="Upstream DNS">
            <input
              type="text"
              value={settings.upstreamDns}
              onChange={(e) => setSettings({ ...settings, upstreamDns: e.target.value })}
              className="input-field"
              placeholder="8.8.8.8"
            />
          </Field>
          <Field label="DNS Port">
            <input
              type="number"
              value={settings.dnsPort}
              onChange={(e) => setSettings({ ...settings, dnsPort: parseInt(e.target.value) || 53 })}
              className="input-field"
              min={1}
              max={65535}
            />
          </Field>
          <Field label="RTMP Port">
            <input
              type="number"
              value={settings.rtmpPort}
              onChange={(e) => setSettings({ ...settings, rtmpPort: parseInt(e.target.value) || 1935 })}
              className="input-field"
              min={1}
              max={65535}
            />
          </Field>
        </div>
      </Section>

      <Section title="Twitch Auto-Forward">
        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoForward}
              onChange={(e) => setSettings({ ...settings, autoForward: e.target.checked })}
              className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-twitch focus:ring-twitch/50"
            />
            <span className="text-sm text-gray-300">Auto-forward stream to Twitch</span>
          </label>
          {settings.autoForward && (
            <div className="grid grid-cols-1 gap-3 pl-7">
              <Field label="Stream Key">
                <input
                  type="password"
                  value={settings.twitchStreamKey ?? ''}
                  onChange={(e) => setSettings({ ...settings, twitchStreamKey: e.target.value })}
                  className="input-field"
                  placeholder="live_..."
                />
              </Field>
              <Field label="Ingest URL">
                <input
                  type="text"
                  value={settings.twitchIngestUrl}
                  onChange={(e) => setSettings({ ...settings, twitchIngestUrl: e.target.value })}
                  className="input-field"
                  placeholder="rtmp://live.twitch.tv/app"
                />
              </Field>
            </div>
          )}
        </div>
      </Section>

      <Section title="Intercept Domains">
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addDomain()}
              className="input-field flex-1"
              placeholder="e.g. live-jfk.twitch.tv"
            />
            <button
              onClick={addDomain}
              className="px-3 py-1.5 text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => setSettings({ ...settings, interceptDomains: [...DEFAULT_TWITCH_INTERCEPT_DOMAINS] })}
              className="px-3 py-1.5 text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
            >
              Reset
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
            {settings.interceptDomains.map((domain) => (
              <span
                key={domain}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-gray-800 text-gray-300 rounded-md border border-gray-700"
              >
                {domain}
                <button
                  onClick={() => removeDomain(domain)}
                  className="text-gray-500 hover:text-red-400 ml-0.5"
                >
                  x
                </button>
              </span>
            ))}
          </div>
        </div>
      </Section>

      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2 text-sm font-medium bg-twitch hover:bg-twitch-dark text-white rounded-lg transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
        <button
          onClick={handleReset}
          className="px-5 py-2 text-sm font-medium bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
        >
          Reset Defaults
        </button>
        {message && (
          <span className={`text-xs ${message.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
            {message.text}
          </span>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
      <h3 className="text-sm font-semibold text-gray-200 mb-4">{title}</h3>
      {children}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  )
}
