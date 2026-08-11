import { BrowserWindow, Menu, Tray, app, nativeImage, screen } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'

const POPOVER_WIDTH = 320
const POPOVER_HEIGHT = 440

let tray: Tray | null = null
let popoverWindow: BrowserWindow | null = null
let mainWindow: BrowserWindow | null = null

function rendererUrl(page: 'index' | 'popover'): string {
  const file = page === 'index' ? 'index.html' : 'popover.html'
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    return `${process.env['ELECTRON_RENDERER_URL']}/${file}`
  }
  return join(__dirname, `../renderer/${file}`)
}

function loadIntoWindow(win: BrowserWindow, page: 'index' | 'popover'): void {
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(rendererUrl(page))
  } else {
    win.loadFile(rendererUrl(page))
  }
}

export function createTray(onToggle: () => void, onOpenDashboard: () => void): Tray {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)
  tray.setTitle('🍅')
  tray.setToolTip('Tomato Alarm')

  tray.on('click', () => {
    onToggle()
  })

  tray.on('right-click', () => {
    const menu = Menu.buildFromTemplate([
      { label: 'Open Dashboard', click: onOpenDashboard },
      { type: 'separator' },
      { label: 'Quit Tomato Alarm', click: () => app.quit() }
    ])
    tray?.popUpContextMenu(menu)
  })

  return tray
}

export function setTrayTitle(title: string): void {
  tray?.setTitle(title)
}

export function getTray(): Tray | null {
  return tray
}

export function createPopoverWindow(): BrowserWindow {
  popoverWindow = new BrowserWindow({
    width: POPOVER_WIDTH,
    height: POPOVER_HEIGHT,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    vibrancy: 'popover',
    visualEffectState: 'active',
    roundedCorners: true,
    acceptFirstMouse: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  loadIntoWindow(popoverWindow, 'popover')

  popoverWindow.on('blur', () => {
    popoverWindow?.hide()
  })

  popoverWindow.on('closed', () => {
    popoverWindow = null
  })

  return popoverWindow
}

export function getPopoverWindow(): BrowserWindow | null {
  return popoverWindow
}

export function togglePopover(): void {
  if (!popoverWindow) return
  if (popoverWindow.isVisible()) {
    popoverWindow.hide()
    return
  }
  positionPopoverNearTray()
  popoverWindow.show()
  popoverWindow.focus()
}

export function hidePopover(): void {
  popoverWindow?.hide()
}

function positionPopoverNearTray(): void {
  if (!tray || !popoverWindow) return
  const trayBounds = tray.getBounds()
  const display = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y })
  const x = Math.round(
    Math.min(
      Math.max(trayBounds.x + trayBounds.width / 2 - POPOVER_WIDTH / 2, display.workArea.x + 8),
      display.workArea.x + display.workArea.width - POPOVER_WIDTH - 8
    )
  )
  const y = Math.round(trayBounds.y + trayBounds.height + 4)
  popoverWindow.setPosition(x, y, false)
}

export function createMainWindow(): BrowserWindow {
  if (mainWindow) {
    mainWindow.show()
    mainWindow.focus()
    return mainWindow
  }

  mainWindow = new BrowserWindow({
    width: 980,
    height: 700,
    minWidth: 760,
    minHeight: 560,
    title: 'Tomato Alarm',
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#fff5f7',
    show: false,
    acceptFirstMouse: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  loadIntoWindow(mainWindow, 'index')

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  return mainWindow
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

export function broadcast(channel: string, payload: unknown): void {
  popoverWindow?.webContents.send(channel, payload)
  mainWindow?.webContents.send(channel, payload)
}
