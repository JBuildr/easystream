import DNS from 'dns2'
import { EventEmitter } from 'events'
import { getLocalIp } from './network-utils'

const { Packet } = DNS

interface DnsServerConfig {
  port: number
  upstreamDns: string
  interceptDomains: string[]
  localIp?: string
}

interface DnsQueryEvent {
  domain: string
  resolved: string
  intercepted: boolean
  timestamp: number
}

export class DnsServer extends EventEmitter {
  private server: ReturnType<typeof DNS.createServer> | null = null
  private resolver: DNS | null = null
  private config: DnsServerConfig
  private running = false

  constructor(config: DnsServerConfig) {
    super()
    this.config = config
  }

  updateConfig(config: Partial<DnsServerConfig>): void {
    Object.assign(this.config, config)
  }

  isRunning(): boolean {
    return this.running
  }

  async start(): Promise<void> {
    if (this.running) {
      throw new Error('DNS server is already running')
    }

    const localIp = this.config.localIp || getLocalIp()

    this.resolver = new DNS({
      nameServers: [this.config.upstreamDns],
      port: 53,
      recursive: true
    })

    this.server = DNS.createServer({
      udp: true,
      tcp: true,
      handle: (request: any, send: any, _client: any) => {
        const response = new Packet(request)
        response.header.qr = 1
        response.header.ra = 1
        response.answers = []

        const questions = request.questions || []
        if (questions.length === 0) {
          send(response)
          return
        }

        const question = questions[0]
        const domain = (question.name?.toLowerCase() || '').replace(/\.$/, '')
        const isIntercepted = this.shouldIntercept(domain)

        if (isIntercepted && question.type === Packet.TYPE.A) {
          response.answers.push({
            name: question.name,
            type: Packet.TYPE.A,
            class: Packet.CLASS.IN,
            ttl: 60,
            address: localIp
          })

          const event: DnsQueryEvent = {
            domain,
            resolved: localIp,
            intercepted: true,
            timestamp: Date.now()
          }
          this.emit('query', event)
          send(response)
        } else {
          this.forwardQuery(request)
            .then((upstreamResponse) => {
              response.answers = upstreamResponse.answers || []
              response.authorities = upstreamResponse.authorities || []
              response.additionals = upstreamResponse.additionals || []
              const event: DnsQueryEvent = {
                domain,
                resolved: upstreamResponse.answers?.[0]?.address || 'N/A',
                intercepted: false,
                timestamp: Date.now()
              }
              this.emit('query', event)
              send(response)
            })
            .catch((err) => {
              this.emit('error', err)
              response.header.rcode = 2 // SERVFAIL
              send(response)
            })
        }
      }
    })

    let earlyError: Error | null = null
    const errorHandler = (err: Error) => {
      earlyError = err
      this.emit('error', err)
    }
    this.server.on('error', errorHandler)

    try {
      const listenPromise = this.server.listen({
        udp: this.config.port,
        tcp: this.config.port
      })

      const errorPromise = new Promise<never>((_, reject) => {
        const check = setInterval(() => {
          if (earlyError) {
            clearInterval(check)
            reject(earlyError)
          }
        }, 50)
        setTimeout(() => {
          clearInterval(check)
        }, 5000)
      })

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`DNS server bind timeout on port ${this.config.port}`)), 5000)
      )

      await Promise.race([listenPromise, errorPromise, timeoutPromise])
      this.running = true
      this.emit('started', { port: this.config.port })
    } catch (err) {
      this.running = false
      try {
        await this.server?.close()
      } catch {}
      this.server = null
      throw err
    }
  }

  async stop(): Promise<void> {
    if (!this.running || !this.server) {
      return
    }
    try {
      await this.server.close()
    } finally {
      this.server = null
      this.resolver = null
      this.running = false
      this.emit('stopped')
    }
  }

  private shouldIntercept(domain: string): boolean {
    const clean = domain.toLowerCase().replace(/\.$/, '')
    return this.config.interceptDomains.some((d) => {
      const pattern = d.toLowerCase().replace(/\.$/, '').replace(/^\*\.?/, '')
      if (d.includes('*')) {
        const regexStr = '^' + d
          .toLowerCase()
          .replace(/\.$/, '')
          .replace(/\./g, '\\.')
          .replace(/\*/g, '.*') + '$'
        return new RegExp(regexStr).test(clean)
      }
      return clean === pattern || clean.endsWith('.' + pattern)
    })
  }

  private async forwardQuery(request: any): Promise<any> {
    if (!this.resolver) {
      throw new Error('DNS resolver not initialized')
    }
    const question = request.questions[0]
    const typeName = Object.entries(Packet.TYPE).find(([, v]) => v === question.type)?.[0] || 'A'
    return this.resolver.resolve(question.name, typeName)
  }
}
