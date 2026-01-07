import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { spawn, ChildProcess } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// IPC Handlers
ipcMain.handle('dialog:openDirectory', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  })
  return result.filePaths[0]
})

ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'Videos', extensions: ['mp4', 'mov', 'avi'] }]
  })
  return result.filePaths[0]
})

const isPackaged = app.isPackaged
const resourcesPath = isPackaged
  ? process.resourcesPath
  : path.join(__dirname, '..')

process.env.APP_ROOT = resourcesPath

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
// In packaged app, __dirname is .../Resources/app.asar/dist-electron
export const MAIN_DIST = __dirname
export const RENDERER_DIST = path.join(__dirname, '../dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null
let pythonProcess: ChildProcess | null = null

function startPythonBackend() {
  const isPackaged = app.isPackaged
  const baseDir = isPackaged ? process.resourcesPath : app.getAppPath()

  const isWin = process.platform === 'win32'
  const pythonRelativePath = isWin
    ? 'python_engine/env/Scripts/python.exe'
    : 'python_engine/env/bin/python3'

  const pythonPath = path.join(baseDir, pythonRelativePath)

  const scriptPath = isPackaged
    ? path.join(baseDir, 'python_engine/main.py')
    : path.join(app.getAppPath(), 'python_engine/main.py')

  console.log('Spawning Python...', pythonPath, scriptPath)
  console.log('Working Directory:', path.join(resourcesPath, 'python_engine'))

  pythonProcess = spawn(pythonPath, [scriptPath], {
    cwd: path.join(resourcesPath, 'python_engine'),
    stdio: 'pipe',
    env: {
      ...process.env,
      PYTHONUNBUFFERED: '1',
      PYTHONPATH: path.join(resourcesPath, 'python_engine')
    }
  })

  pythonProcess.stdout?.on('data', (data) => {
    console.log(`[PYTHON STDOUT] ${data.toString()}`)
  })

  pythonProcess.stderr?.on('data', (data) => {
    console.error(`[PYTHON STDERR] ${data.toString()}`)
  })

  pythonProcess.on('error', (err) => {
    console.error('Failed to start Python backend:', err)
  })

  pythonProcess.on('exit', (code, signal) => {
    console.log(`Python backend exited with code ${code} and signal ${signal}`)
  })
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    const htmlPath = path.join(RENDERER_DIST, 'index.html')
    console.log('Loading HTML from:', htmlPath)
    win.loadFile(htmlPath).catch(err => {
      console.error('Failed to load HTML:', err)
    })
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('will-quit', () => {
  if (pythonProcess) {
    pythonProcess.kill()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  startPythonBackend()
  createWindow()
})
