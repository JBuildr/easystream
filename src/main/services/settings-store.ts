import Store from 'electron-store'
import { getLocalIp } from './network-utils'

interface AppSettings {
  localIp: string
  dnsPort: number
  rtmpPort: number
  upstreamDns: string
  interceptDomains: string[]
  twitchStreamKey?: string
  autoForward: boolean
  twitchIngestUrl: string
}

const DEFAULTS = ['*.live-video.net']

const schema: Store.Schema<AppSettings> = {
  localIp: { type: 'string', default: '' },
  dnsPort: { type: 'number', default: 53, minimum: 1, maximum: 65535 },
  rtmpPort: { type: 'number', default: 1935, minimum: 1, maximum: 65535 },
  upstreamDns: { type: 'string', default: '8.8.8.8' },
  interceptDomains: { type: 'array', items: { type: 'string' }, default: DEFAULTS },
  twitchStreamKey: { type: 'string', default: '' },
  autoForward: { type: 'boolean', default: false },
  twitchIngestUrl: { type: 'string', default: 'rtmp://live.twitch.tv/app' }
}

let store: Store<AppSettings> | null = null

function getStore() {
  if (!store) {
    store = new Store<AppSettings>({
      name: 'easystream-settings',
      schema,
      clearInvalidConfig: true
    })
  }
  return store
}

export function loadSettings(): AppSettings {
  const s = getStore()
  return {
    localIp: s.get('localIp') || getLocalIp(),
    dnsPort: s.get('dnsPort'),
    rtmpPort: s.get('rtmpPort'),
    upstreamDns: s.get('upstreamDns'),
    interceptDomains: s.get('interceptDomains'),
    twitchStreamKey: s.get('twitchStreamKey') || undefined,
    autoForward: s.get('autoForward'),
    twitchIngestUrl: s.get('twitchIngestUrl')
  }
}

export function saveSettings(s: AppSettings) {
  const st = getStore()
  st.set('localIp', s.localIp)
  st.set('dnsPort', s.dnsPort)
  st.set('rtmpPort', s.rtmpPort)
  st.set('upstreamDns', s.upstreamDns)
  st.set('interceptDomains', s.interceptDomains)
  st.set('twitchStreamKey', s.twitchStreamKey ?? '')
  st.set('autoForward', s.autoForward)
  st.set('twitchIngestUrl', s.twitchIngestUrl)
}

export function resetSettings() {
  getStore().clear()
  return loadSettings()
}
