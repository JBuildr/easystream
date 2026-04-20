import { useState, useEffect, useRef } from 'react'
import type { StreamStatusPayload } from '../lib/types'

interface StreamStatsProps {
  streamStatus: StreamStatusPayload | null
}

const MAX_HISTORY = 60

export default function StreamStats({ streamStatus }: StreamStatsProps) {
  const [bitrateHistory, setBitrateHistory] = useState<number[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!streamStatus || streamStatus.status === 'ended') return
    setBitrateHistory((prev) => {
      const next = [...prev, streamStatus.bitrate]
      return next.length > MAX_HISTORY ? next.slice(-MAX_HISTORY) : next
    })
  }, [streamStatus])

  useEffect(() => {
    if (streamStatus?.status === 'ended') {
      setBitrateHistory([])
    }
  }, [streamStatus?.status])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || bitrateHistory.length < 2) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)

    const w = rect.width
    const h = rect.height
    const maxBitrate = Math.max(...bitrateHistory, 1)
    const step = w / (MAX_HISTORY - 1)

    ctx.clearRect(0, 0, w, h)

    const gradient = ctx.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, 'rgba(145, 70, 255, 0.3)')
    gradient.addColorStop(1, 'rgba(145, 70, 255, 0)')

    ctx.beginPath()
    ctx.moveTo(0, h)
    bitrateHistory.forEach((val, i) => {
      const x = i * step
      const y = h - (val / maxBitrate) * h * 0.85
      if (i === 0) ctx.lineTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.lineTo((bitrateHistory.length - 1) * step, h)
    ctx.closePath()
    ctx.fillStyle = gradient
    ctx.fill()

    ctx.beginPath()
    bitrateHistory.forEach((val, i) => {
      const x = i * step
      const y = h - (val / maxBitrate) * h * 0.85
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.strokeStyle = '#9146FF'
    ctx.lineWidth = 2
    ctx.stroke()
  }, [bitrateHistory])

  if (!streamStatus || streamStatus.status === 'ended') {
    return null
  }

  const currentBitrate = bitrateHistory[bitrateHistory.length - 1] ?? 0
  const avgBitrate = bitrateHistory.length > 0
    ? Math.round(bitrateHistory.reduce((a, b) => a + b, 0) / bitrateHistory.length)
    : 0
  const peakBitrate = bitrateHistory.length > 0 ? Math.max(...bitrateHistory) : 0

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
      <h3 className="text-sm font-semibold text-gray-200 mb-4">Bitrate Monitor</h3>
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-xs text-gray-500">Current</p>
          <p className="text-lg font-mono text-twitch-light">{currentBitrate} <span className="text-xs text-gray-500">kbps</span></p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Average</p>
          <p className="text-lg font-mono text-gray-300">{avgBitrate} <span className="text-xs text-gray-500">kbps</span></p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Peak</p>
          <p className="text-lg font-mono text-gray-300">{peakBitrate} <span className="text-xs text-gray-500">kbps</span></p>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full h-24 rounded-lg bg-gray-950/50"
        style={{ display: 'block' }}
      />
    </div>
  )
}
