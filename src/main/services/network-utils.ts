import { networkInterfaces } from 'os'
import { createConnection } from 'net'
import { exec } from 'child_process'

export function getLocalIp(): string {
  const nets = networkInterfaces()
  const found: { name: string; address: string }[] = []

  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family !== 'IPv4' || net.internal) continue
      if (net.address.startsWith('169.254.')) continue
      found.push({ name, address: net.address })
    }
  }

  const isVirtual = (n: string) =>
    /virtualbox|vmware|hyper-v|vEthernet|docker|wsl|loopback|bluetooth/i.test(n)

  const real = found.find((c) => !isVirtual(c.name))
  return real?.address ?? found[0]?.address ?? '127.0.0.1'
}

export function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const sock = createConnection({ port, host: '127.0.0.1' })
    sock.setTimeout(1000)
    sock.on('connect', () => {
      sock.destroy()
      resolve(false)
    })
    sock.on('timeout', () => {
      sock.destroy()
      resolve(true)
    })
    sock.on('error', () => resolve(true))
  })
}

export function isAdmin(): Promise<boolean> {
  if (process.platform !== 'win32') {
    return Promise.resolve(typeof process.getuid === 'function' && process.getuid() === 0)
  }
  return new Promise((resolve) => {
    exec('net session', (err) => resolve(!err))
  })
}

export function addFirewallRule(name: string, port: number, protocol: 'TCP' | 'UDP' = 'TCP'): Promise<void> {
  if (process.platform !== 'win32') return Promise.resolve()
  const cmd = `netsh advfirewall firewall add rule name="EasyStream - ${name}" dir=in action=allow protocol=${protocol} localport=${port}`
  return new Promise((resolve, reject) => {
    exec(cmd, (err) => (err ? reject(err) : resolve()))
  })
}

export function removeFirewallRule(name: string): Promise<void> {
  if (process.platform !== 'win32') return Promise.resolve()
  const cmd = `netsh advfirewall firewall delete rule name="EasyStream - ${name}"`
  return new Promise((resolve, reject) => {
    exec(cmd, (err) => (err ? reject(err) : resolve()))
  })
}
