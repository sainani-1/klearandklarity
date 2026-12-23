const { app, BrowserWindow, Menu, protocol, net, shell, webContents } = require('electron')
const path = require('path')
const fs = require('fs')
const { pathToFileURL } = require('url')

// Serve the built web app over a custom "app://" origin instead of file://.
// This keeps React Router (BrowserRouter / history API) working, and gives the
// app a real origin so fetch() calls to the backend behave normally.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
])

// Packaged builds ship the web app under resources/web (see extraResources).
// In development we read straight from frontend/dist.
function webRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'web')
    : path.join(__dirname, '..', 'frontend', 'dist')
}

// Ctrl +/-/0 zoom controls. Keys are handled in before-input-event so they
// work consistently even while the menu bar is hidden.
const MIN_ZOOM_FACTOR = 0.5
const MAX_ZOOM_FACTOR = 2

function zoomBy(contents, delta) {
  if (!contents) return
  const next = Math.min(
    MAX_ZOOM_FACTOR,
    Math.max(MIN_ZOOM_FACTOR, contents.getZoomFactor() + delta),
  )
  contents.setZoomFactor(next)
}

function resetZoom(contents) {
  if (contents) contents.setZoomFactor(1)
}

function installMenu() {
  const focused = () => webContents.getFocusedWebContents()
  const template = [
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { label: 'Zoom In (Ctrl +)', click: () => zoomBy(focused(), 0.1) },
        { label: 'Zoom Out (Ctrl -)', click: () => zoomBy(focused(), -0.1) },
        { label: 'Actual Size (Ctrl 0)', click: () => resetZoom(focused()) },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // Load the root, not /index.html: BrowserRouter reads the pathname, so
  // /index.html would fall through to the catch-all NotFound route.
  win.loadURL('app://local/')

  // Always start every new window at 100%. Chromium can remember a zoom level
  // for this origin, which made the app look zoomed out on launch.
  let defaultZoomApplied = false
  win.webContents.on('did-finish-load', () => {
    if (defaultZoomApplied) return
    defaultZoomApplied = true
    win.webContents.setZoomFactor(1)
    // Chromium restores its saved per-site zoom slightly after the page loads,
    // so apply once more shortly afterwards to guarantee a 100% start.
    setTimeout(() => {
      if (!win.isDestroyed()) win.webContents.setZoomFactor(1)
    }, 250)
  })

  // Ctrl + / Ctrl - / Ctrl 0 zoom controls. Accept both the unshifted '='
  // and the shifted '+' so Ctrl+Plus works on every keyboard layout.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !input.control) return
    const key = input.key
    if (key === '=' || key === '+' || key === 'Add') {
      event.preventDefault()
      zoomBy(win.webContents, 0.1)
    } else if (key === '-' || key === '_' || key === 'Subtract') {
      event.preventDefault()
      zoomBy(win.webContents, -0.1)
    } else if (key === '0') {
      event.preventDefault()
      resetZoom(win.webContents)
    }
  })

  // Open outbound links in the user's default browser, not inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) shell.openExternal(url)
    return { action: 'deny' }
  })

  return win
}

app.whenReady().then(() => {
  const root = webRoot()

  protocol.handle('app', (request) => {
    let rel = decodeURIComponent(new URL(request.url).pathname)
    if (rel === '/' || rel === '') rel = '/index.html'

    let filePath = path.normalize(path.join(root, rel))

    // Never serve anything outside the bundled web root.
    if (!filePath.startsWith(root)) {
      return new Response('Forbidden', { status: 403 })
    }

    // SPA fallback: unknown routes fall through to index.html.
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(root, 'index.html')
    }

    return net.fetch(pathToFileURL(filePath).toString())
  })

  installMenu()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
