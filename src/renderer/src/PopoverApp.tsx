import { useEffect, useMemo, useState } from 'react'
import type { Category, TimerMode, TimerState } from '../../../shared/types'
import { formatClock, formatDuration, toLocalISODate } from './lib/format'

const DURATION_PRESETS = [15, 25, 45, 60]

function todayISO(): string {
  return toLocalISODate(new Date())
}

export default function PopoverApp(){
  const [categories, setCategories] = useState<Category[]>([])
  const [timerState, setTimerState] = useState<TimerState | null>(null)
  const [mode, setMode] = useState<TimerMode>('countdown')
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [durationMinutes, setDurationMinutes] = useState(25)
  const [todayTotalSeconds, setTodayTotalSeconds] = useState(0)

  useEffect(() => {
    window.api.categories.list().then((cats: Category[]) => {
      setCategories(cats.filter((c) => !c.archived))
      if (cats.length > 0) setSelectedCategoryId((prev) => prev ?? cats[0].id)
    })
    window.api.timer.getState().then(setTimerState)
    refreshTodayTotal()

    const offUpdate = window.api.timer.onUpdate((state) => setTimerState(state as TimerState))
    const offFinished = window.api.timer.onFinished(() => refreshTodayTotal())
    return () => {
      offUpdate()
      offFinished()
    }
  }, [])

  function refreshTodayTotal(): void {
    window.api.sessions.listByDay(todayISO()).then((sessions: { durationSeconds: number }[]) => {
      const total = sessions.reduce((sum, s) => sum + s.durationSeconds, 0)
      setTodayTotalSeconds(total)
    })
  }

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  )

  const isActive = timerState && timerState.status !== 'idle'

  async function handleStart(): Promise<void> {
    const state = await window.api.timer.start({
      mode,
      categoryId: selectedCategoryId,
      durationMinutes: mode === 'countdown' ? durationMinutes : undefined
    })
    setTimerState(state)
  }

  async function handlePauseResume(): Promise<void> {
    if (!timerState) return
    const state =
      timerState.status === 'running' ? await window.api.timer.pause() : await window.api.timer.resume()
    setTimerState(state)
  }

  async function handleStop(): Promise<void> {
    await window.api.timer.stop()
    setTimerState(await window.api.timer.getState())
    refreshTodayTotal()
  }

  async function handleDiscard(): Promise<void> {
    await window.api.timer.discard()
    setTimerState(await window.api.timer.getState())
  }

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === timerState?.categoryId) ?? null,
    [categories, timerState]
  )

  const remaining =
    timerState && timerState.mode === 'countdown'
      ? Math.max(0, timerState.plannedDurationSeconds - timerState.elapsedSeconds)
      : timerState?.elapsedSeconds ?? 0

  const progress =
    timerState && timerState.mode === 'countdown' && timerState.plannedDurationSeconds > 0
      ? Math.min(1, timerState.elapsedSeconds / timerState.plannedDurationSeconds)
      : 0

  return (
    <div className="popover">
      <div className="popover-header">
        <span className="popover-title">🍅 Tomato Alarm</span>
        <span className="popover-today">Today: {formatDuration(todayTotalSeconds)}</span>
      </div>

      {!isActive && (
        <div className="popover-body-content">
          <div className="mode-toggle">
            <button
              className={mode === 'countdown' ? 'mode-btn active' : 'mode-btn'}
              onClick={() => setMode('countdown')}
            >
              Countdown
            </button>
            <button
              className={mode === 'stopwatch' ? 'mode-btn active' : 'mode-btn'}
              onClick={() => setMode('stopwatch')}
            >
              Count Up
            </button>
          </div>

          <label className="field-label">Category</label>
          <select
            className="category-select"
            value={selectedCategoryId ?? ''}
            onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {mode === 'countdown' && (
            <>
              <label className="field-label">Duration (minutes)</label>
              <div className="duration-presets">
                {DURATION_PRESETS.map((p) => (
                  <button
                    key={p}
                    className={durationMinutes === p ? 'preset-btn active' : 'preset-btn'}
                    onClick={() => setDurationMinutes(p)}
                  >
                    {p}
                  </button>
                ))}
                <input
                  type="number"
                  className="duration-input"
                  min={1}
                  max={480}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value)))}
                />
              </div>
            </>
          )}

          <button className="btn btn-primary start-btn" onClick={handleStart} disabled={!selectedCategory}>
            Start
          </button>
        </div>
      )}

      {isActive && timerState && (
        <div className="popover-body-content active-timer">
          <div className="active-category">
            <span className="dot" style={{ background: activeCategory?.color ?? '#ec4899' }} />
            {activeCategory?.name ?? 'Uncategorized'}
          </div>

          <div className="timer-display">{formatClock(remaining)}</div>

          {timerState.mode === 'countdown' && (
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
            </div>
          )}

          <div className="timer-controls">
            <button className="btn btn-secondary" onClick={handlePauseResume}>
              {timerState.status === 'running' ? 'Pause' : 'Resume'}
            </button>
            <button className="btn btn-primary" onClick={handleStop}>
              Stop &amp; Save
            </button>
          </div>
          <button className="btn btn-danger discard-btn" onClick={handleDiscard}>
            Discard session
          </button>
        </div>
      )}

      <div className="popover-footer">
        <button className="btn btn-ghost" onClick={() => window.api.windows.openDashboard()}>
          Open Dashboard
        </button>
        <button className="btn btn-ghost" onClick={() => window.api.windows.closePopover()}>
          Close
        </button>
      </div>
    </div>
  )
}
