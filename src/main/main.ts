import { app, BrowserWindow, Menu, shell, dialog } from 'electron'
import { join } from 'path'
import { exec } from 'child_process'
import { registerIpcHandlers } from './ipc-handlers'
import { isAdmin, addFirewallRule } from './services/network-utils'

let win: BrowserWindow | null = null

function createWindow() {
  win = new BrowserWindow({
    width: 1024,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    title: 'EasyStream',
    backgroundColor: '#0f0f0f',
    show: false,
    icon: join(__dirname, '../../build/icon.png'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.once('ready-to-show', () => win?.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

async function ensureAdmin() {
  if (await isAdmin()) return true

  if (process.platform !== 'win32') {
    dialog.showErrorBox(
      'Root required',
      'EasyStream needs root privileges to bind port 53. Run with sudo.'
    )
    return false
  }

  const { response } = await dialog.showMessageBox({
    type: 'warning',
    title: 'EasyStream',
    message: 'Administrator privileges required.',
    detail: 'Port 53 (DNS) needs elevation. Restart as admin, or continue without DNS interception.',
    buttons: ['Restart as Admin', 'Continue Anyway'],
    defaultId: 0,
    cancelId: 1
  })

  if (response === 0) {
    const exe = process.argv[0].replace(/'/g, "''")
    const args = process.argv.slice(1).join("','")
    exec(`powershell -Command "Start-Process '${exe}' -ArgumentList '${args}' -Verb RunAs"`, (err) => {
      if (err) dialog.showErrorBox('Elevation failed', err.message)
      app.quit()
    })
    return false
  }
  return true
}

async function setupFirewall() {
  if (!(await isAdmin())) return
  try {
    await addFirewallRule('DNS-UDP', 53, 'UDP')
    await addFirewallRule('DNS-TCP', 53, 'TCP')
    await addFirewallRule('RTMP', 1935, 'TCP')
  } catch {}
}

app.whenReady().then(async () => {
  if (!(await ensureAdmin())) return
  Menu.setApplicationMenu(null)
  registerIpcHandlers()
  await setupFirewall()
  createWindow()
})

app.on('window-all-closed', () => app.quit())

export function getMainWindow() {
  return win
}
