import type { AppSettings } from './types'

export const DEFAULT_TWITCH_INTERCEPT_DOMAINS = [
  '*.live-video.net'
]

export const DEFAULT_SETTINGS: AppSettings = {
  localIp: '',
  dnsPort: 53,
  rtmpPort: 1935,
  upstreamDns: '8.8.8.8',
  interceptDomains: DEFAULT_TWITCH_INTERCEPT_DOMAINS,
  autoForward: false,
  twitchIngestUrl: 'rtmp://live.twitch.tv/app'
}

export const IPC_CHANNELS = {
  STREAM_STATUS: 'stream:status',
  DNS_QUERY: 'dns:query',
  ERROR: 'error'
} as const
