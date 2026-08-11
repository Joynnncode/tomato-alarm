import { useEffect, useMemo, useState } from 'react'
import type { SessionRecord } from '../../../../shared/types'
import DayTimeline from '../components/DayTimeline'
import SessionEditModal from '../components/SessionEditModal'
import { useCategories } from '../lib/CategoriesContext'
import { addLocalDays, formatDuration, formatTimeOfDay, toLocalISODate } from '../lib/format'

function formatDateLabel(dateISO: string): string {
  const d = new Date(`${dateISO}T00:00:00`)
  const today = toLocalISODate(new Date())
  const yesterday = addLocalDays(today, -1)
  if (dateISO === today) return 'Today'
  if (dateISO === yesterday) return 'Yesterday'
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export default function TodayView(){
  const [dateISO, setDateISO] = useState(toLocalISODate(new Date()))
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

  const categoryBreakdown = useMemo(() => {
    const byCategory = new Map<number | null, number>()
    for (const s of sessions) {
      byCategory.set(s.categoryId, (byCategory.get(s.categoryId) ?? 0) + s.durationSeconds)
    }
    const max = Math.max(...byCategory.values(), 1)
    return Array.from(byCategory.entries())
      .map(([categoryId, totalSeconds]) => ({
        category: categoryById(categoryId),
        totalSeconds,
        pct: (totalSeconds / max) * 100
      }))
      .sort((a, b) => b.totalSeconds - a.totalSeconds)
  }, [sessions, categoryById])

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
          <button className="date-nav-btn" onClick={() => setDateISO((d) => addLocalDays(d, -1))}>
            ‹
          </button>
          <span className="date-label">{formatDateLabel(dateISO)}</span>
          <button
            className="date-nav-btn"
            onClick={() => setDateISO((d) => addLocalDays(d, 1))}
            disabled={dateISO >= toLocalISODate(new Date())}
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

            {categoryBreakdown.length > 0 && (
              <div className="category-breakdown" style={{ marginTop: 16 }}>
                {categoryBreakdown.map((c) => (
                  <div className="breakdown-row" key={c.category?.id ?? 'none'}>
                    <span className="breakdown-label">
                      <span className="dot" style={{ background: c.category?.color ?? '#c9b9c1' }} />
                      {c.category?.name ?? 'Uncategorized'}
                    </span>
                    <div className="breakdown-bar-track">
                      <div
                        className="breakdown-bar-fill"
                        style={{ width: `${c.pct}%`, background: c.category?.color ?? '#c9b9c1' }}
                      />
                    </div>
                    <span className="breakdown-duration">{formatDuration(c.totalSeconds)}</span>
                  </div>
                ))}
              </div>
            )}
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
