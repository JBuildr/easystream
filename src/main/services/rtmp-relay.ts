import NodeMediaServer from 'node-media-server'
import { EventEmitter } from 'events'
import { StreamMonitor } from './stream-monitor'

interface RtmpRelayConfig {
  rtmpPort: number
  autoForward: boolean
  twitchStreamKey?: string
  twitchIngestUrl: string
}

export class RtmpRelay extends EventEmitter {
  private nms: NodeMediaServer | null = null
  private config: RtmpRelayConfig
  private running = false
  private monitor: StreamMonitor
  private bytesInterval: ReturnType<typeof setInterval> | null = null

  constructor(config: RtmpRelayConfig) {
    super()
    this.config = config
    this.monitor = new StreamMonitor()
    this.monitor.on('status', (payload) => this.emit('status', payload))
  }

  updateConfig(config: Partial<RtmpRelayConfig>): void {
    Object.assign(this.config, config)
  }

  isRunning(): boolean {
    return this.running
  }

  getMonitor(): StreamMonitor {
    return this.monitor
  }

  async start(): Promise<void> {
    if (this.running) {
      throw new Error('RTMP relay is already running')
    }

    const nmsConfig: Record<string, any> = {
      logType: 3,
      rtmp: {
        port: this.config.rtmpPort,
        chunk_size: 4096,
        gop_cache: false,
        ping: 30,
        ping_timeout: 60
      }
    }

    if (this.config.autoForward && this.config.twitchStreamKey) {
      nmsConfig.relay = {
        ffmpeg: '',
        tasks: [
          {
            app: 'live',
            mode: 'push',
            edge: `${this.config.twitchIngestUrl}/${this.config.twitchStreamKey}`
          }
        ]
      }
    }

    this.nms = new NodeMediaServer(nmsConfig)

    this.nms.on('preConnect', (_id: string, args: any) => {
      this.emit('preConnect', { id: _id, args })
    })

    this.nms.on('postConnect', (id: string, args: any) => {
      this.emit('postConnect', { id, args })
    })

    this.nms.on('prePublish', (id: string, streamPath: string, _args: any) => {
      const sourceIp = this.getSessionIp(id)
      this.monitor.startSession(id, sourceIp, streamPath)
      this.emit('publish', { id, streamPath, sourceIp })
    })

    this.nms.on('donePublish', (id: string, _streamPath: string, _args: any) => {
      this.monitor.endSession(id)
      this.emit('unpublish', { id })
    })

    this.nms.on('prePlay', (id: string, streamPath: string, _args: any) => {
      this.emit('play', { id, streamPath })
    })

    this.nms.on('donePlay', (id: string, _streamPath: string, _args: any) => {
      this.emit('donePlay', { id })
    })

    this.nms.run()
    this.running = true

    this.bytesInterval = setInterval(() => this.pollSessionBytes(), 1000)

    this.emit('started', { port: this.config.rtmpPort })
  }

  private pollSessionBytes(): void {
    if (!this.nms) return
    for (const session of this.monitor.getActiveSessions()) {
      try {
        const nmsSession: any = this.nms.getSession(session.id)
        if (!nmsSession) continue
        const bytes =
          nmsSession.socket?.bytesRead ??
          nmsSession.inBytes ??
          nmsSession.bytesRead ??
          0
        if (bytes > 0) {
          this.monitor.updateBytes(session.id, bytes)
        }
      } catch {
        // Session closed between iterations
      }
    }
  }

  async stop(): Promise<void> {
    if (!this.running || !this.nms) {
      return
    }
    try {
      if (this.bytesInterval) {
        clearInterval(this.bytesInterval)
        this.bytesInterval = null
      }
      this.nms.stop()
      this.monitor.reset()
    } finally {
      this.nms = null
      this.running = false
      this.emit('stopped')
    }
  }

  private getSessionIp(id: string): string {
    if (!this.nms) return 'unknown'
    try {
      const session = this.nms.getSession(id)
      return session?.ip || session?.socket?.remoteAddress || 'unknown'
    } catch {
      return 'unknown'
    }
  }
}
