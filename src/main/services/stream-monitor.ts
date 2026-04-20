import { EventEmitter } from 'events'

interface MonitoredSession {
  id: string
  startedAt: Date
  sourceIp: string
  streamPath: string
  bitrate: number
  status: 'connecting' | 'live' | 'ended'
  bytesReceived: number
  lastBytesCheck: number
  lastCheckTime: number
}

export class StreamMonitor extends EventEmitter {
  private sessions = new Map<string, MonitoredSession>()
  private pollInterval: ReturnType<typeof setInterval> | null = null
  private readonly POLL_MS = 2000

  startSession(id: string, sourceIp: string, streamPath = ''): void {
    const now = Date.now()
    const session: MonitoredSession = {
      id,
      startedAt: new Date(),
      sourceIp,
      streamPath,
      bitrate: 0,
      status: 'connecting',
      bytesReceived: 0,
      lastBytesCheck: 0,
      lastCheckTime: now
    }
    this.sessions.set(id, session)
    this.emitStatus(session)

    setTimeout(() => {
      const s = this.sessions.get(id)
      if (s && s.status === 'connecting') {
        s.status = 'live'
        this.emitStatus(s)
      }
    }, 2000)

    if (!this.pollInterval) {
      this.pollInterval = setInterval(() => this.poll(), this.POLL_MS)
    }
  }

  endSession(id: string): void {
    const session = this.sessions.get(id)
    if (session) {
      session.status = 'ended'
      session.bitrate = 0
      this.emitStatus(session)
      this.sessions.delete(id)
    }
    if (this.sessions.size === 0 && this.pollInterval) {
      clearInterval(this.pollInterval)
      this.pollInterval = null
    }
  }

  updateBytes(id: string, bytes: number): void {
    const session = this.sessions.get(id)
    if (session) {
      session.bytesReceived = bytes
    }
  }

  getActiveSessions(): MonitoredSession[] {
    return Array.from(this.sessions.values()).filter((s) => s.status !== 'ended')
  }

  reset(): void {
    for (const [id] of this.sessions) {
      this.endSession(id)
    }
    if (this.pollInterval) {
      clearInterval(this.pollInterval)
      this.pollInterval = null
    }
    this.sessions.clear()
  }

  private poll(): void {
    const now = Date.now()
    for (const session of this.sessions.values()) {
      if (session.status === 'ended') continue
      const elapsed = (now - session.lastCheckTime) / 1000
      if (elapsed > 0) {
        const bytesDelta = session.bytesReceived - session.lastBytesCheck
        session.bitrate = Math.round((bytesDelta * 8) / elapsed / 1000)
        session.lastBytesCheck = session.bytesReceived
        session.lastCheckTime = now
      }
      this.emitStatus(session)
    }
  }

  private emitStatus(session: MonitoredSession): void {
    this.emit('status', {
      status: session.status,
      bitrate: session.bitrate,
      sourceIp: session.sourceIp,
      bytesReceived: session.bytesReceived,
      streamPath: session.streamPath
    })
  }
}
