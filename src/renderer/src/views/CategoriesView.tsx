import { useState } from 'react'
import type { Category } from '../../../../shared/types'
import { useCategories } from '../lib/CategoriesContext'
import { CATEGORY_PALETTE } from '../lib/palette'

function ColorSwatches({
  value,
  onChange
}: {
  value: string
  onChange: (color: string) => void
}){
  return (
    <div className="swatch-row">
      {CATEGORY_PALETTE.map((color) => (
        <button
          key={color}
          className={color === value ? 'swatch active' : 'swatch'}
          style={{ background: color }}
          onClick={() => onChange(color)}
          aria-label={color}
        />
      ))}
    </div>
  )
}

function CategoryRow({ category, onChanged }: { category: Category; onChanged: () => void }){
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(category.name)
  const [color, setColor] = useState(category.color)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(): Promise<void> {
    if (!name.trim()) return
    setSaving(true)
    setError(null)
    try {
      await window.api.categories.update({ id: category.id, name: name.trim(), color })
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this category.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleArchive(): Promise<void> {
    try {
      await window.api.categories.update({ id: category.id, archived: !category.archived })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this category.')
    }
  }

  async function remove(): Promise<void> {
    if (!confirm(`Delete "${category.name}"? Past sessions will keep their time but become uncategorized.`)) {
      return
    }
    try {
      await window.api.categories.delete(category.id)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this category.')
    }
  }

  if (editing) {
    return (
      <div className="category-row category-row-editing card">
        <input
          className="category-name-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <ColorSwatches value={color} onChange={setColor} />
        {error && <div className="form-error">{error}</div>}
        <div className="category-row-actions">
          <button className="btn btn-ghost" onClick={() => setEditing(false)} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>
            Save
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className={category.archived ? 'category-row archived' : 'category-row'}>
        <span className="dot" style={{ background: category.color }} />
        <span className="category-row-name">{category.name}</span>
        <div className="category-row-actions">
          <button className="btn btn-ghost" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button className="btn btn-ghost" onClick={toggleArchive}>
            {category.archived ? 'Unarchive' : 'Archive'}
          </button>
          <button className="btn btn-danger" onClick={remove}>
            Delete
          </button>
        </div>
      </div>
      {error && <div className="form-error">{error}</div>}
    </div>
  )
}

export default function CategoriesView(){
  const { categories, refresh } = useCategories()
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(CATEGORY_PALETTE[0])
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const active = categories.filter((c) => !c.archived)
  const archived = categories.filter((c) => c.archived)

  async function handleCreate(): Promise<void> {
    if (!newName.trim()) return
    setCreating(true)
    setCreateError(null)
    try {
      await window.api.categories.create({ name: newName.trim(), color: newColor })
      setNewName('')
      await refresh()
    } catch (err) {
      setCreateError(
        err instanceof Error && /UNIQUE/.test(err.message)
          ? `A category named "${newName.trim()}" already exists.`
          : 'Could not create this category. Please try again.'
      )
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Categories</div>
          <div className="page-subtitle">Organize what you track — study, work, French, reading…</div>
        </div>
      </div>

      <div className="card add-category-card">
        <div className="form-row">
          <label>New category</label>
          <input
            placeholder="e.g. Learn French"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
        </div>
        <ColorSwatches value={newColor} onChange={setNewColor} />
        {createError && <div className="form-error">{createError}</div>}
        <button className="btn btn-primary" onClick={handleCreate} disabled={creating || !newName.trim()}>
          Add category
        </button>
      </div>

      <div className="section-title" style={{ marginTop: 22 }}>
        Active
      </div>
      <div className="category-list">
        {active.map((c) => (
          <CategoryRow key={c.id} category={c} onChanged={refresh} />
        ))}
      </div>

      {archived.length > 0 && (
        <>
          <div className="section-title" style={{ marginTop: 22 }}>
            Archived
          </div>
          <div className="category-list">
            {archived.map((c) => (
              <CategoryRow key={c.id} category={c} onChanged={refresh} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
