import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { RangeSummary } from '../../../../shared/types'
import { useCategories } from '../lib/CategoriesContext'
import { formatDuration } from '../lib/format'

type RangeType = 'week' | 'year'

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
]

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function startOfWeek(d: Date): Date {
  const copy = new Date(d)
  const day = copy.getDay() // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day // move to Monday
  copy.setDate(copy.getDate() + diff)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export default function HistoryView(){
  const [rangeType, setRangeType] = useState<RangeType>('week')
  const [anchor, setAnchor] = useState(new Date())
  const [summary, setSummary] = useState<RangeSummary | null>(null)
  const { categoryById } = useCategories()

  const { startISO, endISO, label } = useMemo(() => {
    if (rangeType === 'week') {
      const start = startOfWeek(anchor)
      const end = new Date(start)
      end.setDate(end.getDate() + 6)
      const label = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
      return { startISO: toISODate(start), endISO: toISODate(end), label }
    }
    const year = anchor.getFullYear()
    return {
      startISO: `${year}-01-01`,
      endISO: `${year}-12-31`,
      label: String(year)
    }
  }, [rangeType, anchor])

  useEffect(() => {
    window.api.summary.range(startISO, endISO).then(setSummary)
  }, [startISO, endISO])

  const chartData = useMemo(() => {
    if (!summary) return []
    if (rangeType === 'week') {
      const start = startOfWeek(anchor)
      return WEEKDAY_LABELS.map((label, i) => {
        const d = new Date(start)
        d.setDate(d.getDate() + i)
        const iso = toISODate(d)
        const entry = summary.byDate.find((e) => e.date === iso)
        return { label, minutes: Math.round((entry?.totalSeconds ?? 0) / 60) }
      })
    }
    const year = anchor.getFullYear()
    return MONTH_LABELS.map((label, i) => {
      const monthPrefix = `${year}-${String(i + 1).padStart(2, '0')}`
      const total = summary.byDate
        .filter((e) => e.date.startsWith(monthPrefix))
        .reduce((sum, e) => sum + e.totalSeconds, 0)
      return { label, minutes: Math.round(total / 60) }
    })
  }, [summary, rangeType, anchor])

  const categoryBreakdown = useMemo(() => {
    if (!summary) return []
    const max = Math.max(...summary.byCategory.map((c) => c.totalSeconds), 1)
    return [...summary.byCategory]
      .sort((a, b) => b.totalSeconds - a.totalSeconds)
      .map((c) => ({
        category: categoryById(c.categoryId),
        totalSeconds: c.totalSeconds,
        pct: (c.totalSeconds / max) * 100
      }))
  }, [summary, categoryById])

  function shiftRange(delta: number): void {
    setAnchor((prev) => {
      const next = new Date(prev)
      if (rangeType === 'week') next.setDate(next.getDate() + delta * 7)
      else next.setFullYear(next.getFullYear() + delta)
      return next
    })
  }

  const total = summary?.totalSeconds ?? 0

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">History</div>
          <div className="page-subtitle">Conclusions from your tracked time — by week or by year.</div>
        </div>
        <div className="date-nav">
          <div className="mode-toggle" style={{ width: 160 }}>
            <button
              className={rangeType === 'week' ? 'mode-btn active' : 'mode-btn'}
              onClick={() => setRangeType('week')}
            >
              Week
            </button>
            <button
              className={rangeType === 'year' ? 'mode-btn active' : 'mode-btn'}
              onClick={() => setRangeType('year')}
            >
              Year
            </button>
          </div>
          <button className="date-nav-btn" onClick={() => shiftRange(-1)}>
            ‹
          </button>
          <span className="date-label">{label}</span>
          <button className="date-nav-btn" onClick={() => shiftRange(1)}>
            ›
          </button>
        </div>
      </div>

      <div className="card today-total-card">
        <div className="today-total-value">{formatDuration(total)}</div>
        <div className="today-total-label">total tracked this {rangeType}</div>
      </div>

      <div className="card chart-card">
        <div className="section-title">{rangeType === 'week' ? 'Daily breakdown' : 'Monthly breakdown'}</div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--pink-100)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--ink-500)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--ink-500)' }} axisLine={false} tickLine={false} width={36} />
            <Tooltip
              formatter={(value: number) => [formatDuration(value * 60), 'Tracked']}
              contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 12 }}
            />
            <Bar dataKey="minutes" radius={[6, 6, 0, 0]} fill="#ec4899" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card chart-card">
        <div className="section-title">By category</div>
        {categoryBreakdown.length === 0 ? (
          <div className="empty-state" style={{ padding: '30px 0' }}>
            <span>No sessions in this range.</span>
          </div>
        ) : (
          <div className="category-breakdown">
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
    </div>
  )
}
