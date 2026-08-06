import { useEffect, useState } from 'react'
import type { SessionRecord } from '../../../../shared/types'
import DayTimeline from '../components/DayTimeline'
import SessionEditModal from '../components/SessionEditModal'
import { useCategories } from '../lib/CategoriesContext'
import { formatDuration, formatTimeOfDay } from '../lib/format'

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function addDays(dateISO: string, delta: number): string {
  const d = new Date(`${dateISO}T00:00:00`)
  d.setDate(d.getDate() + delta)
  return toISODate(d)
}

function formatDateLabel(dateISO: string): string {
  const d = new Date(`${dateISO}T00:00:00`)
  const today = toISODate(new Date())
  const yesterday = addDays(today, -1)
  if (dateISO === today) return 'Today'
  if (dateISO === yesterday) return 'Yesterday'
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export default function TodayView(){
  const [dateISO, setDateISO] = useState(toISODate(new Date()))
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [selected, setSelected] = useState<SessionRecord | null>(null)
  const { categoryById, activeCategories } = useCategories()

  function load(): void {
    window.api.sessions.listByDay(dateISO).then(setSessions)
  }

  useEffect(load, [dateISO])

  const total = sessions.reduce((sum, s) => sum + s.durationSeconds, 0)
  const sorted = [...sessions].sort(
    (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  )

  async function handleAddManual(): Promise<void> {
    const now = new Date()
    const start = new Date(now.getTime() - 30 * 60 * 1000)
    const created = await window.api.sessions.createManual({
      categoryId: activeCategories[0]?.id ?? null,
      startTime: start.toISOString(),
      endTime: now.toISOString(),
      note: null
    })
    load()
    setSelected(created)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Today</div>
          <div className="page-subtitle">See exactly what you spent your day on.</div>
        </div>
        <div className="date-nav">
          <button className="date-nav-btn" onClick={() => setDateISO((d) => addDays(d, -1))}>
            ‹
          </button>
          <span className="date-label">{formatDateLabel(dateISO)}</span>
          <button
            className="date-nav-btn"
            onClick={() => setDateISO((d) => addDays(d, 1))}
            disabled={dateISO >= toISODate(new Date())}
          >
            ›
          </button>
        </div>
      </div>

      <div className="today-layout">
        <div>
          <div className="card today-total-card">
            <div className="today-total-value">{formatDuration(total)}</div>
            <div className="today-total-label">tracked on {formatDateLabel(dateISO).toLowerCase()}</div>
          </div>

          <button className="btn btn-secondary" style={{ marginBottom: 14, width: '100%' }} onClick={handleAddManual}>
            + Add past session
          </button>

          {sorted.length === 0 ? (
            <div className="empty-state card" style={{ padding: '40px 16px' }}>
              <span className="empty-state-emoji">🍅</span>
              <span>No sessions yet for this day.</span>
            </div>
          ) : (
            <div className="session-list">
              {sorted.map((s) => {
                const cat = categoryById(s.categoryId)
                return (
                  <button key={s.id} className="session-item" onClick={() => setSelected(s)}>
                    <span className="dot" style={{ background: cat?.color ?? '#c9b9c1' }} />
                    <span className="session-item-info">
                      <span className="session-item-name">{cat?.name ?? 'Uncategorized'}</span>
                      <span className="session-item-time">
                        {formatTimeOfDay(s.startTime)} – {formatTimeOfDay(s.endTime)}
                      </span>
                    </span>
                    <span className="session-item-duration">{formatDuration(s.durationSeconds)}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="card timeline-card">
          <DayTimeline dateISO={dateISO} sessions={sessions} onSelect={setSelected} />
        </div>
      </div>

      {selected && (
        <SessionEditModal
          session={selected}
          onClose={() => setSelected(null)}
          onSaved={load}
          onDeleted={load}
        />
      )}
    </div>
  )
}
