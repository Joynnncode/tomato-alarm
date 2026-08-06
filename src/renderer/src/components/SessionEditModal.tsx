import { useState } from 'react'
import type { SessionRecord } from '../../../../shared/types'
import { useCategories } from '../lib/CategoriesContext'
import { fromDatetimeLocal, toDatetimeLocal } from '../lib/format'

interface Props {
  session: SessionRecord
  onClose: () => void
  onSaved: () => void
  onDeleted: () => void
}

export default function SessionEditModal({ session, onClose, onSaved, onDeleted }: Props){
  const { activeCategories } = useCategories()
  const [categoryId, setCategoryId] = useState<number | null>(session.categoryId)
  const [startTime, setStartTime] = useState(toDatetimeLocal(session.startTime))
  const [endTime, setEndTime] = useState(toDatetimeLocal(session.endTime))
  const [note, setNote] = useState(session.note ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave(): Promise<void> {
    setError(null)
    const start = fromDatetimeLocal(startTime)
    const end = fromDatetimeLocal(endTime)
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      setError('End time must be after start time.')
      return
    }
    setSaving(true)
    try {
      await window.api.sessions.update({
        id: session.id,
        categoryId,
        startTime: start,
        endTime: end,
        note: note.trim() || null
      })
      onSaved()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(): Promise<void> {
    setSaving(true)
    try {
      await window.api.sessions.delete(session.id)
      onDeleted()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">Edit session</div>

        <div className="form-row">
          <label>Category</label>
          <select
            value={categoryId ?? ''}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Uncategorized</option>
            {activeCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-row-inline">
          <div className="form-row">
            <label>Start</label>
            <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="form-row">
            <label>End</label>
            <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <label>Note (optional)</label>
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>

        {error && <div style={{ color: '#d1436a', fontSize: 12 }}>{error}</div>}

        <div className="modal-actions">
          <button className="btn btn-danger" onClick={handleDelete} disabled={saving}>
            Delete
          </button>
          <div className="modal-actions-right">
            <button className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
