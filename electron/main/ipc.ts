import { Notification, ipcMain } from 'electron'
import { IPC } from '../../shared/ipcChannels'
import type {
  CreateCategoryInput,
  StartTimerInput,
  UpdateCategoryInput,
  UpdateSessionInput
} from '../../shared/types'
import { categoriesRepo, computeRangeSummary, sessionsRepo } from './db'
import { timerManager } from './timer'
import { broadcast, createMainWindow, hidePopover, setTrayTitle } from './windows'

function formatTrayTitle(): string {
  const state = timerManager.getState()
  if (state.status === 'idle') return '🍅'
  const remaining =
    state.mode === 'countdown'
      ? Math.max(0, state.plannedDurationSeconds - state.elapsedSeconds)
      : state.elapsedSeconds
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const time = `${mins}:${secs.toString().padStart(2, '0')}`
  const icon = state.status === 'paused' ? '⏸' : state.mode === 'countdown' ? '🍅' : '⏱'
  return `${icon} ${time}`
}

export function registerIpcHandlers(): void {
  // Categories
  ipcMain.handle(IPC.CATEGORIES_LIST, () => categoriesRepo.list())
  ipcMain.handle(IPC.CATEGORIES_CREATE, (_e, input: CreateCategoryInput) =>
    categoriesRepo.create(input)
  )
  ipcMain.handle(IPC.CATEGORIES_UPDATE, (_e, input: UpdateCategoryInput) =>
    categoriesRepo.update(input)
  )
  ipcMain.handle(IPC.CATEGORIES_DELETE, (_e, id: number) => categoriesRepo.delete(id))

  // Sessions
  ipcMain.handle(IPC.SESSIONS_LIST_BY_DAY, (_e, dateISO: string) =>
    sessionsRepo.listByDay(dateISO)
  )
  ipcMain.handle(IPC.SESSIONS_LIST_BY_RANGE, (_e, startISO: string, endISO: string) =>
    sessionsRepo.listByRange(startISO, endISO)
  )
  ipcMain.handle(IPC.SESSIONS_UPDATE, (_e, input: UpdateSessionInput) =>
    sessionsRepo.update(input)
  )
  ipcMain.handle(IPC.SESSIONS_DELETE, (_e, id: number) => sessionsRepo.delete(id))
  ipcMain.handle(
    IPC.SESSIONS_CREATE_MANUAL,
    (
      _e,
      input: {
        categoryId: number | null
        startTime: string
        endTime: string
        note: string | null
      }
    ) => {
      const durationSeconds = Math.max(
        0,
        Math.round((new Date(input.endTime).getTime() - new Date(input.startTime).getTime()) / 1000)
      )
      return sessionsRepo.create({
        categoryId: input.categoryId,
        mode: 'stopwatch',
        startTime: input.startTime,
        endTime: input.endTime,
        durationSeconds,
        plannedDurationSeconds: null,
        note: input.note
      })
    }
  )

  // Summary
  ipcMain.handle(IPC.SUMMARY_RANGE, (_e, startISO: string, endISO: string) =>
    computeRangeSummary(startISO, endISO)
  )

  // Timer
  ipcMain.handle(IPC.TIMER_GET_STATE, () => timerManager.getState())
  ipcMain.handle(IPC.TIMER_START, (_e, input: StartTimerInput) => timerManager.start(input))
  ipcMain.handle(IPC.TIMER_PAUSE, () => timerManager.pause())
  ipcMain.handle(IPC.TIMER_RESUME, () => timerManager.resume())
  ipcMain.handle(IPC.TIMER_STOP, () => timerManager.stop())
  ipcMain.handle(IPC.TIMER_DISCARD, () => timerManager.discard())

  timerManager.on('update', () => {
    setTrayTitle(formatTrayTitle())
    broadcast(IPC.TIMER_UPDATE_EVENT, timerManager.getState())
  })

  timerManager.on('finished', (categoryId: number | null) => {
    setTrayTitle(formatTrayTitle())
    broadcast(IPC.TIMER_FINISHED_EVENT, { categoryId })
    const notification = new Notification({
      title: 'Tomato Alarm',
      body: 'Time is up! Great work — session saved.',
      silent: false
    })
    notification.show()
  })

  // Windows
  ipcMain.on(IPC.OPEN_DASHBOARD, () => {
    createMainWindow()
  })
  ipcMain.on(IPC.CLOSE_POPOVER, () => {
    hidePopover()
  })
}
