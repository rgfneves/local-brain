import { app, BrowserWindow, ipcMain, globalShortcut } from 'electron'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { appendFileSync, mkdirSync, existsSync } from 'fs'
import { initDb } from './database'
import { setupIpcHandlers } from './ipcHandlers'

function getLogPath() {
  const logDir = join(app.getPath('userData'), 'LocalBrain')
  if (!existsSync(logDir)) mkdirSync(logDir, { recursive: true })
  return join(logDir, 'error.log')
}

function logError(context: string, err: unknown) {
  const line = `[${new Date().toISOString()}] ${context}: ${err instanceof Error ? err.stack ?? err.message : String(err)}\n`
  try { appendFileSync(getLogPath(), line) } catch {}
  console.error(line)
}

process.on('uncaughtException', (err) => logError('uncaughtException', err))
process.on('unhandledRejection', (err) => logError('unhandledRejection', err))

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let win: BrowserWindow | null = null
let quickWin: BrowserWindow | null = null

// __dirname = .../app.asar/dist-electron  (prod) ou .../dist-electron (dev)
// dist      = .../app.asar/dist           (prod) ou .../dist           (dev)
const DIST_ELECTRON = __dirname
const DIST = join(__dirname, '../dist')
const VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? join(__dirname, '../../public')
  : DIST

process.env.DIST_ELECTRON = DIST_ELECTRON
process.env.DIST = DIST
process.env.VITE_PUBLIC = VITE_PUBLIC

const preload = join(__dirname, 'preload.mjs')
const url = process.env.VITE_DEV_SERVER_URL
const indexHtml = join(DIST, 'index.html')

function createWindow() {
  win = new BrowserWindow({
    title: 'Local Brain',
    width: 1200,
    height: 800,
    webPreferences: {
      preload,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (url) {
    win.loadURL(url)
    win.webContents.openDevTools()
  } else {
    win.loadFile(indexHtml).catch((err) => logError('loadFile', err))
  }

  // F12 abre DevTools em qualquer ambiente
  win.webContents.on('before-input-event', (_, input) => {
    if (input.key === 'F12') win?.webContents.openDevTools()
  })

  win.webContents.on('did-fail-load', (_, code, desc, url) => {
    logError('did-fail-load', `${code} ${desc} ${url}`)
  })

  win.webContents.on('render-process-gone', (_, details) => {
    logError('render-process-gone', JSON.stringify(details))
  })

  win.on('closed', () => {
    win = null
  })
}

function createQuickInputWindow() {
  quickWin = new BrowserWindow({
    width: 650,
    height: 180,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    show: false,
    resizable: false,
    webPreferences: {
      preload,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (url) {
    quickWin.loadURL(url + '#/quick')
  } else {
    quickWin.loadFile(indexHtml, { hash: '/quick' })
  }

  // Ocultar ao perder o foco para comportamento de Spotlight
  quickWin.on('blur', () => {
    if (quickWin && !quickWin.isDestroyed()) quickWin.hide()
  })

  quickWin.on('closed', () => {
    quickWin = null
  })
}

app.whenReady().then(() => {
  initDb()
  setupIpcHandlers()
  createWindow()
  createQuickInputWindow()

  // Registrar atalho global
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    if (quickWin) {
      if (quickWin.isVisible()) {
        quickWin.hide()
      } else {
        quickWin.show()
        quickWin.focus()
      }
    }
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  const allWindows = BrowserWindow.getAllWindows()
  if (allWindows.length) {
    win?.focus()
  } else {
    createWindow()
  }
})

ipcMain.handle('ping', () => 'pong')

ipcMain.handle('hide-quick-input', () => {
  if (quickWin && quickWin.isVisible()) {
    quickWin.hide()
  }
})
