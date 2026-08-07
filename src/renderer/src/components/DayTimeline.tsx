import type { SessionRecord } from '../../../../shared/types'
import { useCategories } from '../lib/CategoriesContext'
import { formatDuration, formatTimeOfDay, toLocalISODate } from '../lib/format'

const PX_PER_HOUR = 56
const HOURS = Array.from({ length: 24 }, (_, i) => i)

interface Props {
  dateISO: string
  sessions: SessionRecord[]
  onSelect: (session: SessionRecord) => void
}

function minutesSinceMidnight(date: Date, dayStart: Date): number {
  return (date.getTime() - dayStart.getTime()) / 60000
}

export default function DayTimeline({ dateISO, sessions, onSelect }: Props){
  const { categoryById } = useCategories()
  const dayStart = new Date(`${dateISO}T00:00:00`)
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)
  const now = new Date()
  const isToday = dateISO === toLocalISODate(new Date())
  const nowTop = isToday ? (minutesSinceMidnight(now, dayStart) / 60) * PX_PER_HOUR : null

  return (
    <div className="timeline-scroll">
      <div className="timeline" style={{ height: 24 * PX_PER_HOUR }}>
        {HOURS.map((h) => (
          <div key={h} className="timeline-hour-row" style={{ height: PX_PER_HOUR }}>
            <span className="timeline-hour-label">
              {h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`}
            </span>
            <div className="timeline-hour-line" />
          </div>
        ))}

        {nowTop !== null && (
          <div className="timeline-now-line" style={{ top: nowTop }}>
            <span className="timeline-now-dot" />
          </div>
        )}

        {sessions.map((s) => {
          const start = new Date(s.startTime) < dayStart ? dayStart : new Date(s.startTime)
          const end = new Date(s.endTime) > dayEnd ? dayEnd : new Date(s.endTime)
          const top = (minutesSinceMidnight(start, dayStart) / 60) * PX_PER_HOUR
          const rawHeight = (minutesSinceMidnight(end, dayStart) / 60) * PX_PER_HOUR - top
          const height = Math.max(rawHeight, 5)
          const category = categoryById(s.categoryId)
          const showLabel = height >= 22

          return (
            <button
              key={s.id}
              className="timeline-block"
              style={{
                top,
                height,
                left: 68,
                right: 8,
                background: (category?.color ?? '#c9b9c1') + '26',
                borderLeft: `3px solid ${category?.color ?? '#c9b9c1'}`
              }}
              onClick={() => onSelect(s)}
              title={`${category?.name ?? 'Uncategorized'} · ${formatTimeOfDay(s.startTime)}–${formatTimeOfDay(s.endTime)}`}
            >
              {showLabel && (
                <span className="timeline-block-label">
                  {category?.name ?? 'Uncategorized'}
                  <span className="timeline-block-duration">{formatDuration(s.durationSeconds)}</span>
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
