import { contextBridge, ipcRenderer } from 'electron'
import type { AppSettings, IpcApi } from '../renderer/src/lib/types'

const api: IpcApi = {
  settings: {
    save: (settings: AppSettings) => ipcRenderer.invoke('settings:save', settings),
    load: () => ipcRenderer.invoke('settings:load')
  },
  dns: {
    start: () => ipcRenderer.invoke('dns:start'),
    stop: () => ipcRenderer.invoke('dns:stop')
  },
  rtmp: {
    start: () => ipcRenderer.invoke('rtmp:start'),
    stop: () => ipcRenderer.invoke('rtmp:stop')
  },
  network: {
    getLocalIp: () => ipcRenderer.invoke('network:getLocalIp')
  },
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    const validChannels = ['stream:status', 'dns:query', 'error']
    if (validChannels.includes(channel)) {
      const listener = (_event: Electron.IpcRendererEvent, ...args: unknown[]) => callback(...args)
      ipcRenderer.on(channel, listener)
      return () => {
        ipcRenderer.removeListener(channel, listener)
      }
    }
    return () => {}
  }
}

contextBridge.exposeInMainWorld('api', api)
