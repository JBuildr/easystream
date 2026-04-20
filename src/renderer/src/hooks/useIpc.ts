import { useEffect, useCallback } from 'react'

export function useIpcEvent<T = unknown>(
  channel: string,
  handler: (data: T) => void
): void {
  useEffect(() => {
    const unsubscribe = window.api.on(channel, (data) => {
      handler(data as T)
    })
    return unsubscribe
  }, [channel, handler])
}

export function useSettings() {
  const save = useCallback(async (settings: Parameters<typeof window.api.settings.save>[0]) => {
    return window.api.settings.save(settings)
  }, [])

  const load = useCallback(async () => {
    return window.api.settings.load()
  }, [])

  return { save, load }
}

export function useDns() {
  const start = useCallback(() => window.api.dns.start(), [])
  const stop = useCallback(() => window.api.dns.stop(), [])
  return { start, stop }
}

export function useRtmp() {
  const start = useCallback(() => window.api.rtmp.start(), [])
  const stop = useCallback(() => window.api.rtmp.stop(), [])
  return { start, stop }
}

export function useNetwork() {
  const getLocalIp = useCallback(() => window.api.network.getLocalIp(), [])
  return { getLocalIp }
}
