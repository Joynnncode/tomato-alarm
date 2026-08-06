import { EventEmitter } from 'events'
import type { StartTimerInput, TimerState } from '../../shared/types'
import { sessionsRepo } from './db'

const IDLE_STATE: TimerState = {
  status: 'idle',
  mode: 'stopwatch',
  categoryId: null,
  plannedDurationSeconds: 0,
  elapsedSeconds: 0,
  startedAt: null
}

class TimerManager extends EventEmitter {
  private state: TimerState = { ...IDLE_STATE }
  private interval: NodeJS.Timeout | null = null
  private segmentStartMs = 0
  private baseElapsedSeconds = 0
  private sessionStartTime: string | null = null

  getState(): TimerState {
    return { ...this.state }
  }

  start(input: StartTimerInput): TimerState {
    this.clearInterval()
    const plannedDurationSeconds =
      input.mode === 'countdown' ? Math.max(1, Math.round((input.durationMinutes ?? 25) * 60)) : 0

    this.baseElapsedSeconds = 0
    this.segmentStartMs = Date.now()
    this.sessionStartTime = new Date().toISOString()

    this.state = {
      status: 'running',
      mode: input.mode,
      categoryId: input.categoryId,
      plannedDurationSeconds,
      elapsedSeconds: 0,
      startedAt: this.sessionStartTime
    }

    this.tick()
    this.interval = setInterval(() => this.tick(), 1000)
    return this.getState()
  }

  pause(): TimerState {
    if (this.state.status !== 'running') return this.getState()
    this.clearInterval()
    this.baseElapsedSeconds = this.currentElapsed()
    this.state = { ...this.state, status: 'paused', elapsedSeconds: this.baseElapsedSeconds }
    this.emit('update', this.getState())
    return this.getState()
  }

  resume(): TimerState {
    if (this.state.status !== 'paused') return this.getState()
    this.segmentStartMs = Date.now()
    this.state = { ...this.state, status: 'running' }
    this.interval = setInterval(() => this.tick(), 1000)
    this.tick()
    return this.getState()
  }

  stop(): { state: TimerState; saved: boolean } {
    if (this.state.status === 'idle') return { state: this.getState(), saved: false }
    this.clearInterval()
    const elapsed = this.currentElapsed()
    const saved = elapsed >= 1
    if (saved && this.sessionStartTime) {
      const endTime = new Date().toISOString()
      sessionsRepo.create({
        categoryId: this.state.categoryId,
        mode: this.state.mode,
        startTime: this.sessionStartTime,
        endTime,
        durationSeconds: elapsed,
        plannedDurationSeconds:
          this.state.mode === 'countdown' ? this.state.plannedDurationSeconds : null,
        note: null
      })
    }
    this.reset()
    return { state: this.getState(), saved }
  }

  discard(): TimerState {
    this.clearInterval()
    this.reset()
    return this.getState()
  }

  private reset(): void {
    this.state = { ...IDLE_STATE }
    this.baseElapsedSeconds = 0
    this.sessionStartTime = null
    this.emit('update', this.getState())
  }

  private currentElapsed(): number {
    if (this.state.status === 'running') {
      return this.baseElapsedSeconds + Math.floor((Date.now() - this.segmentStartMs) / 1000)
    }
    return this.state.elapsedSeconds
  }

  private tick(): void {
    const elapsed = this.currentElapsed()

    if (this.state.mode === 'countdown' && elapsed >= this.state.plannedDurationSeconds) {
      this.state = { ...this.state, elapsedSeconds: this.state.plannedDurationSeconds }
      this.clearInterval()
      if (this.sessionStartTime) {
        const endTime = new Date().toISOString()
        sessionsRepo.create({
          categoryId: this.state.categoryId,
          mode: this.state.mode,
          startTime: this.sessionStartTime,
          endTime,
          durationSeconds: this.state.plannedDurationSeconds,
          plannedDurationSeconds: this.state.plannedDurationSeconds,
          note: null
        })
      }
      const finishedCategoryId = this.state.categoryId
      this.reset()
      this.emit('finished', finishedCategoryId)
      return
    }

    this.state = { ...this.state, elapsedSeconds: elapsed }
    this.emit('update', this.getState())
  }

  private clearInterval(): void {
    if (this.interval) {
      clearInterval(this.interval)
      this.interval = null
    }
  }
}

export const timerManager = new TimerManager()
