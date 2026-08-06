import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../../shared/ipcChannels'
import type {
  CreateCategoryInput,
  StartTimerInput,
  UpdateCategoryInput,
  UpdateSessionInput
} from '../../shared/types'

const api = {
  categories: {
    list: () => ipcRenderer.invoke(IPC.CATEGORIES_LIST),
    create: (input: CreateCategoryInput) => ipcRenderer.invoke(IPC.CATEGORIES_CREATE, input),
    update: (input: UpdateCategoryInput) => ipcRenderer.invoke(IPC.CATEGORIES_UPDATE, input),
    delete: (id: number) => ipcRenderer.invoke(IPC.CATEGORIES_DELETE, id)
  },
  sessions: {
    listByDay: (dateISO: string) => ipcRenderer.invoke(IPC.SESSIONS_LIST_BY_DAY, dateISO),
    listByRange: (startISO: string, endISO: string) =>
      ipcRenderer.invoke(IPC.SESSIONS_LIST_BY_RANGE, startISO, endISO),
    update: (input: UpdateSessionInput) => ipcRenderer.invoke(IPC.SESSIONS_UPDATE, input),
    delete: (id: number) => ipcRenderer.invoke(IPC.SESSIONS_DELETE, id),
    createManual: (input: {
      categoryId: number | null
      startTime: string
      endTime: string
      note: string | null
    }) => ipcRenderer.invoke(IPC.SESSIONS_CREATE_MANUAL, input)
  },
  summary: {
    range: (startISO: string, endISO: string) =>
      ipcRenderer.invoke(IPC.SUMMARY_RANGE, startISO, endISO)
  },
  timer: {
    getState: () => ipcRenderer.invoke(IPC.TIMER_GET_STATE),
    start: (input: StartTimerInput) => ipcRenderer.invoke(IPC.TIMER_START, input),
    pause: () => ipcRenderer.invoke(IPC.TIMER_PAUSE),
    resume: () => ipcRenderer.invoke(IPC.TIMER_RESUME),
    stop: () => ipcRenderer.invoke(IPC.TIMER_STOP),
    discard: () => ipcRenderer.invoke(IPC.TIMER_DISCARD),
    onUpdate: (cb: (state: unknown) => void) => {
      const listener = (_e: unknown, state: unknown) => cb(state)
      ipcRenderer.on(IPC.TIMER_UPDATE_EVENT, listener)
      return () => ipcRenderer.removeListener(IPC.TIMER_UPDATE_EVENT, listener)
    },
    onFinished: (cb: (payload: { categoryId: number | null }) => void) => {
      const listener = (_e: unknown, payload: { categoryId: number | null }) => cb(payload)
      ipcRenderer.on(IPC.TIMER_FINISHED_EVENT, listener)
      return () => ipcRenderer.removeListener(IPC.TIMER_FINISHED_EVENT, listener)
    }
  },
  windows: {
    openDashboard: () => ipcRenderer.send(IPC.OPEN_DASHBOARD),
    closePopover: () => ipcRenderer.send(IPC.CLOSE_POPOVER)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type Api = typeof api
