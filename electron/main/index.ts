import { app, BrowserWindow } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { initDb } from './db'
import { registerIpcHandlers } from './ipc'
import { createMainWindow, createPopoverWindow, createTray, togglePopover } from './windows'

// Tomato Alarm is a menu-bar app: no Dock icon while idle, keep running when all windows close.
if (process.platform === 'darwin') {
  app.dock?.hide()
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.tomatoalarm.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  initDb()
  registerIpcHandlers()
  createPopoverWindow()
  createTray(
    () => togglePopover(),
    () => createMainWindow()
  )

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // Keep the app alive in the menu bar even with no windows open.
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
