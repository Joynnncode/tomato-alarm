export interface Category {
  id: number
  name: string
  color: string
  archived: boolean
  sortOrder: number
  createdAt: string
}

export type TimerMode = 'stopwatch' | 'countdown'

export interface SessionRecord {
  id: number
  categoryId: number | null
  mode: TimerMode
  startTime: string // ISO string
  endTime: string // ISO string
  durationSeconds: number
  plannedDurationSeconds: number | null
  note: string | null
}

export type TimerStatus = 'idle' | 'running' | 'paused'

export interface TimerState {
  status: TimerStatus
  mode: TimerMode
  categoryId: number | null
  plannedDurationSeconds: number // for countdown; 0 for stopwatch
  elapsedSeconds: number
  startedAt: string | null // ISO timestamp when current run segment started
}

export interface StartTimerInput {
  mode: TimerMode
  categoryId: number | null
  durationMinutes?: number // required for countdown
}

export interface CreateCategoryInput {
  name: string
  color: string
}

export interface UpdateCategoryInput {
  id: number
  name?: string
  color?: string
  archived?: boolean
  sortOrder?: number
}

export interface UpdateSessionInput {
  id: number
  categoryId?: number | null
  startTime?: string
  endTime?: string
  note?: string | null
}

export interface DaySummary {
  date: string // yyyy-MM-dd
  totalSeconds: number
  byCategory: { categoryId: number | null; totalSeconds: number }[]
}

export interface RangeSummary {
  totalSeconds: number
  byCategory: { categoryId: number | null; totalSeconds: number }[]
  byDate: { date: string; totalSeconds: number }[]
}
