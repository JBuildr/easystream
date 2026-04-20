import { ipcMain, BrowserWindow } from 'electron'
import { DnsServer } from './services/dns-server'
import { RtmpRelay } from './services/rtmp-relay'
import { getLocalIp } from './services/network-utils'
import { loadSettings, saveSettings } from './services/settings-store'

const DEFAULT_DOMAINS = ['*.live-video.net']

let dns: DnsServer | null = null
let rtmp: RtmpRelay | null = null

function broadcast(channel: string, ...args: unknown[]) {
  for (const w of BrowserWindow.getAllWindows()) {
    w.webContents.send(channel, ...args)
  }
}

type DnsStartConfig = {
  port?: number
  upstreamDns?: string
  interceptDomains?: string[]
  localIp?: string
}

type RtmpStartConfig = {
  rtmpPort?: number
  autoForward?: boolean
  twitchStreamKey?: string
  twitchIngestUrl?: string
}

export function registerIpcHandlers() {
  ipcMain.handle('settings:save', async (_e, settings) => {
    try {
      saveSettings(settings)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('settings:load', async () => {
    try {
      return loadSettings()
    } catch (err: any) {
      broadcast('error', { message: err.message, code: 'SETTINGS_LOAD_FAILED' })
      return null
    }
  })

  ipcMain.handle('dns:start', async (_e, cfg?: DnsStartConfig) => {
    try {
      if (dns?.isRunning()) await dns.stop()

      dns = new DnsServer({
        port: cfg?.port ?? 53,
        upstreamDns: cfg?.upstreamDns ?? '8.8.8.8',
        interceptDomains: cfg?.interceptDomains ?? DEFAULT_DOMAINS,
        localIp: cfg?.localIp ?? getLocalIp()
      })

      dns.on('query', (e) => broadcast('dns:query', e))
      dns.on('error', (err: Error) =>
        broadcast('error', { message: err.message, code: 'DNS_ERROR' })
      )

      await dns.start()
      return { success: true }
    } catch (err: any) {
      broadcast('error', { message: err.message, code: 'DNS_START_FAILED' })
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('dns:stop', async () => {
    try {
      if (dns) {
        await dns.stop()
        dns = null
      }
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rtmp:start', async (_e, cfg?: RtmpStartConfig) => {
    try {
      if (rtmp?.isRunning()) await rtmp.stop()

      rtmp = new RtmpRelay({
        rtmpPort: cfg?.rtmpPort ?? 1935,
        autoForward: cfg?.autoForward ?? false,
        twitchStreamKey: cfg?.twitchStreamKey,
        twitchIngestUrl: cfg?.twitchIngestUrl ?? 'rtmp://live.twitch.tv/app'
      })

      rtmp.on('status', (p) => broadcast('stream:status', p))
      rtmp.on('publish', (info) =>
        broadcast('stream:status', {
          status: 'connecting',
          bitrate: 0,
          sourceIp: info.sourceIp,
          streamPath: info.streamPath
        })
      )
      rtmp.on('unpublish', () => broadcast('stream:status', { status: 'ended', bitrate: 0 }))

      await rtmp.start()
      return { success: true }
    } catch (err: any) {
      broadcast('error', { message: err.message, code: 'RTMP_START_FAILED' })
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rtmp:stop', async () => {
    try {
      if (rtmp) {
        await rtmp.stop()
        rtmp = null
      }
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('network:getLocalIp', async () => getLocalIp())
}

export const getDnsServer = () => dns
export const getRtmpRelay = () => rtmp
