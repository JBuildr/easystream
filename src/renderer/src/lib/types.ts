export interface AppSettings {
  localIp: string
  dnsPort: number
  rtmpPort: number
  upstreamDns: string
  interceptDomains: string[]
  twitchStreamKey?: string
  autoForward: boolean
  twitchIngestUrl: string
}

export interface StreamSession {
  id: string
  startedAt: Date
  sourceIp: string
  bitrate: number
  status: 'connecting' | 'live' | 'ended'
  bytesReceived: number
}

export interface StreamStatusPayload {
  status: StreamSession['status']
  bitrate: number
  sourceIp?: string
  bytesReceived?: number
  streamPath?: string
}

export interface DnsQueryPayload {
  domain: string
  resolved: string
  intercepted: boolean
  timestamp: number
}

export interface ErrorPayload {
  message: string
  code: string
}

export interface IpcApi {
  settings: {
    save: (settings: AppSettings) => Promise<{ success: boolean }>
    load: () => Promise<AppSettings | null>
  }
  dns: {
    start: () => Promise<{ success: boolean }>
    stop: () => Promise<{ success: boolean }>
  }
  rtmp: {
    start: () => Promise<{ success: boolean }>
    stop: () => Promise<{ success: boolean }>
  }
  network: {
    getLocalIp: () => Promise<string>
  }
  on: (channel: string, callback: (...args: unknown[]) => void) => () => void
}

declare global {
  interface Window {
    api: IpcApi
  }
}
