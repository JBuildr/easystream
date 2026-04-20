import { useState, useCallback } from 'react'
import { useIpcEvent } from './useIpc'
import type { StreamStatusPayload } from '../lib/types'
import { IPC_CHANNELS } from '../lib/constants'

interface StreamState {
  status: StreamStatusPayload['status'] | 'offline'
  bitrate: number
  sourceIp: string
  bytesReceived: number
  streamPath: string
  isLive: boolean
  isConnecting: boolean
}

const INITIAL_STATE: StreamState = {
  status: 'offline',
  bitrate: 0,
  sourceIp: '',
  bytesReceived: 0,
  streamPath: '',
  isLive: false,
  isConnecting: false
}

/** Subscribes to real-time stream status updates via IPC. */
export function useStreamStatus(): StreamState {
  const [state, setState] = useState<StreamState>(INITIAL_STATE)

  const handleStatus = useCallback((payload: StreamStatusPayload) => {
    setState((prev) => ({
      status: payload.status,
      bitrate: payload.bitrate,
      sourceIp: payload.sourceIp ?? prev.sourceIp,
      bytesReceived: payload.bytesReceived ?? 0,
      streamPath: payload.streamPath ?? prev.streamPath,
      isLive: payload.status === 'live',
      isConnecting: payload.status === 'connecting'
    }))
  }, [])

  useIpcEvent<StreamStatusPayload>(IPC_CHANNELS.STREAM_STATUS, handleStatus)

  return state
}
