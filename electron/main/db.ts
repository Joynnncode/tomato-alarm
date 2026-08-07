import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import type {
  Category,
  CreateCategoryInput,
  RangeSummary,
  SessionRecord,
  UpdateCategoryInput,
  UpdateSessionInput
} from '../../shared/types'

const DEFAULT_CATEGORIES: { name: string; color: string }[] = [
  { name: 'Study', color: '#ec4899' },
  { name: 'Work', color: '#f472b6' },
  { name: 'Reading', color: '#fb7185' },
  { name: 'Learn French', color: '#f9a8d4' }
]

let db: Database.Database

// Local calendar-day string (never UTC), so summaries group sessions by the
// day they actually happened in the user's timezone.
function toLocalDateKey(d: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function initDb(): void {
  const dbPath = join(app.getPath('userData'), 'tomato-alarm.sqlite3')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      color TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER,
      mode TEXT NOT NULL CHECK(mode IN ('stopwatch','countdown')),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      planned_duration_seconds INTEGER,
      note TEXT,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_start_time ON sessions(start_time);
  `)

  const count = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }
  if (count.c === 0) {
    const insert = db.prepare(
      'INSERT INTO categories (name, color, archived, sort_order, created_at) VALUES (?, ?, 0, ?, ?)'
    )
    DEFAULT_CATEGORIES.forEach((cat, i) => {
      insert.run(cat.name, cat.color, i, new Date().toISOString())
    })
  }
}

function rowToCategory(row: any): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    archived: !!row.archived,
    sortOrder: row.sort_order,
    createdAt: row.created_at
  }
}

function rowToSession(row: any): SessionRecord {
  return {
    id: row.id,
    categoryId: row.category_id,
    mode: row.mode,
    startTime: row.start_time,
    endTime: row.end_time,
    durationSeconds: row.duration_seconds,
    plannedDurationSeconds: row.planned_duration_seconds,
    note: row.note
  }
}

export const categoriesRepo = {
  list(): Category[] {
    const rows = db
      .prepare('SELECT * FROM categories ORDER BY archived ASC, sort_order ASC, id ASC')
      .all()
    return rows.map(rowToCategory)
  },
  create(input: CreateCategoryInput): Category {
    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM categories')
      .get() as { m: number }
    const info = db
      .prepare(
        'INSERT INTO categories (name, color, archived, sort_order, created_at) VALUES (?, ?, 0, ?, ?)'
      )
      .run(input.name.trim(), input.color, maxOrder.m + 1, new Date().toISOString())
    return rowToCategory(
      db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid)
    )
  },
  update(input: UpdateCategoryInput): Category {
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(input.id) as any
    if (!existing) throw new Error('Category not found')
    const name = input.name !== undefined ? input.name.trim() : existing.name
    const color = input.color !== undefined ? input.color : existing.color
    const archived = input.archived !== undefined ? (input.archived ? 1 : 0) : existing.archived
    const sortOrder = input.sortOrder !== undefined ? input.sortOrder : existing.sort_order
    db.prepare(
      'UPDATE categories SET name = ?, color = ?, archived = ?, sort_order = ? WHERE id = ?'
    ).run(name, color, archived, sortOrder, input.id)
    return rowToCategory(db.prepare('SELECT * FROM categories WHERE id = ?').get(input.id))
  },
  delete(id: number): void {
    db.prepare('UPDATE sessions SET category_id = NULL WHERE category_id = ?').run(id)
    db.prepare('DELETE FROM categories WHERE id = ?').run(id)
  }
}

export const sessionsRepo = {
  create(session: Omit<SessionRecord, 'id'>): SessionRecord {
    const info = db
      .prepare(
        `INSERT INTO sessions (category_id, mode, start_time, end_time, duration_seconds, planned_duration_seconds, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        session.categoryId,
        session.mode,
        session.startTime,
        session.endTime,
        session.durationSeconds,
        session.plannedDurationSeconds,
        session.note
      )
    return rowToSession(db.prepare('SELECT * FROM sessions WHERE id = ?').get(info.lastInsertRowid))
  },
  update(input: UpdateSessionInput): SessionRecord {
    const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(input.id) as any
    if (!existing) throw new Error('Session not found')
    const categoryId = input.categoryId !== undefined ? input.categoryId : existing.category_id
    const startTime = input.startTime !== undefined ? input.startTime : existing.start_time
    const endTime = input.endTime !== undefined ? input.endTime : existing.end_time
    const durationSeconds = Math.max(
      0,
      Math.round((new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000)
    )
    const note = input.note !== undefined ? input.note : existing.note
    db.prepare(
      'UPDATE sessions SET category_id = ?, start_time = ?, end_time = ?, duration_seconds = ?, note = ? WHERE id = ?'
    ).run(categoryId, startTime, endTime, durationSeconds, note, input.id)
    return rowToSession(db.prepare('SELECT * FROM sessions WHERE id = ?').get(input.id))
  },
  delete(id: number): void {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(id)
  },
  listByDay(dateISO: string): SessionRecord[] {
    const start = new Date(`${dateISO}T00:00:00`).toISOString()
    const end = new Date(`${dateISO}T23:59:59.999`).toISOString()
    const rows = db
      .prepare(
        'SELECT * FROM sessions WHERE start_time <= ? AND end_time >= ? ORDER BY start_time ASC'
      )
      .all(end, start)
    return rows.map(rowToSession)
  },
  listByRange(startDateISO: string, endDateISO: string): SessionRecord[] {
    const start = new Date(`${startDateISO}T00:00:00`).toISOString()
    const end = new Date(`${endDateISO}T23:59:59.999`).toISOString()
    const rows = db
      .prepare(
        'SELECT * FROM sessions WHERE start_time <= ? AND end_time >= ? ORDER BY start_time ASC'
      )
      .all(end, start)
    return rows.map(rowToSession)
  }
}

export function computeRangeSummary(startISO: string, endISO: string): RangeSummary {
  const sessions = sessionsRepo.listByRange(startISO, endISO)
  const byCategoryMap = new Map<number | null, number>()
  const byDateMap = new Map<string, number>()
  let totalSeconds = 0

  for (const s of sessions) {
    totalSeconds += s.durationSeconds
    byCategoryMap.set(s.categoryId, (byCategoryMap.get(s.categoryId) ?? 0) + s.durationSeconds)
    const dateKey = toLocalDateKey(new Date(s.startTime))
    byDateMap.set(dateKey, (byDateMap.get(dateKey) ?? 0) + s.durationSeconds)
  }

  return {
    totalSeconds,
    byCategory: Array.from(byCategoryMap.entries()).map(([categoryId, secs]) => ({
      categoryId,
      totalSeconds: secs
    })),
    byDate: Array.from(byDateMap.entries())
      .map(([date, secs]) => ({ date, totalSeconds: secs }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }
}
