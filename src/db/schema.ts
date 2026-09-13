import Dexie, { type EntityTable } from 'dexie'
import { v7 as uuid } from 'uuid'
import { cjkRatio } from '../lib/units'
import type { Mode } from '../lib/cfg'
import type { ThemeFam } from '../lib/theme'

// Day-0 同步就绪字段（wayfinder 数据模型定稿）：uuid v7 主键、updated_at、deleted_at、user_id 可空。
// 本期本地删除为硬删；Stage 2 引入同步时改为墓碑写法，schema 已就位。
export interface Book {
  id: string
  title: string
  text: string
  cjk: boolean
  is_sample?: boolean
  label?: string        // 书库标签（想读/在读/已读/自定义），非索引字段
  toc?: { t: string; para: number }[]  // 目录锚点（导入时探测：EPUB nav / PDF outline / TXT 章节题式，存段落序号），非索引
  created_at: number
  updated_at: number
  deleted_at: null
  user_id: null
}
export interface SessionRec {
  id: string
  book_id: string
  mode: Mode
  wpm: number
  units: number
  duration_ms: number
  rating: number | null
  comp?: number          // 读后理解测验得分 0–100，可空：未做过测验
  finished_at: number
  updated_at: number
  deleted_at: null
  user_id: null
  theme_fam?: ThemeFam   // 训练时的界面主题族（v3：明暗是一级分类维度）
  theme_mode?: 'light' | 'dark'  // 可空：字段后加，旧记录无此维度
}
export interface Progress {
  id: string
  book_id: string
  unit_offset: number
  total_units: number
  mode: Mode
  updated_at: number
  deleted_at: null
  user_id: null
}

export const db = new Dexie('speedread') as Dexie & {
  books: EntityTable<Book, 'id'>
  sessions: EntityTable<SessionRec, 'id'>
  progress: EntityTable<Progress, 'id'>
}

db.version(1).stores({
  books: 'id, created_at, updated_at',
  sessions: 'id, book_id, finished_at, updated_at',
  progress: 'id, &book_id, updated_at',
})

const now = () => Date.now()

export async function addBook(b: { title: string; text: string; is_sample?: boolean; toc?: { t: string; para: number }[] }): Promise<Book> {
  const book: Book = {
    id: uuid(),
    title: b.title,
    text: b.text,
    cjk: cjkRatio(b.text) > 0.3,
    is_sample: b.is_sample,
    toc: b.toc,
    created_at: now(),
    updated_at: now(),
    deleted_at: null,
    user_id: null,
  }
  await db.books.add(book)
  return book
}

// 删除书 → 连带删除其会话记录与进度（阅读记录语义决策）
export async function deleteBookCascade(bookId: string): Promise<void> {
  await db.transaction('rw', db.books, db.sessions, db.progress, async () => {
    await db.books.delete(bookId)
    await db.sessions.where('book_id').equals(bookId).delete()
    await db.progress.where('book_id').equals(bookId).delete()
  })
}

export async function recordSession(book: Book, mode: Mode, wpm: number, units: number, durationMs: number, theme: { fam: ThemeFam; mode: 'light' | 'dark' }): Promise<SessionRec> {
  const rec: SessionRec = {
    id: uuid(), book_id: book.id, mode, wpm, units, duration_ms: durationMs,
    rating: null, finished_at: now(), updated_at: now(), deleted_at: null, user_id: null,
    theme_fam: theme.fam, theme_mode: theme.mode,
  }
  await db.sessions.add(rec)
  return rec
}

export async function rateSession(id: string, rating: number): Promise<void> {
  await db.sessions.update(id, { rating, updated_at: now() })
}

// 读后理解测验回填（训练完或伴读结算后做测验时调用）
export async function setSessionComp(id: string, comp: number): Promise<void> {
  await db.sessions.update(id, { comp, updated_at: now() })
}

// 书库编辑：改标题 / 标签
export async function updateBook(id: string, patch: { title?: string; label?: string }): Promise<void> {
  await db.books.update(id, { ...patch, updated_at: now() })
}

export async function saveProgress(bookId: string, unitOffset: number, totalUnits: number, mode: Mode): Promise<void> {
  const ex = await db.progress.where('book_id').equals(bookId).first()
  if (ex) {
    await db.progress.update(ex.id, { unit_offset: unitOffset, total_units: totalUnits, mode, updated_at: now() })
  } else {
    await db.progress.add({ id: uuid(), book_id: bookId, unit_offset: unitOffset, total_units: totalUnits, mode, updated_at: now(), deleted_at: null, user_id: null })
  }
  // 状态自动流转：动了 → 在读；读完 → 已读。只接管预设态（想读/在读/无标签），自定义标签不动，已读不回退
  const b = await db.books.get(bookId)
  if (b && (b.label == null || b.label === '想读' || b.label === '在读')) {
    const next = totalUnits > 0 && unitOffset >= totalUnits ? '已读' : unitOffset > 0 ? '在读' : b.label
    if (next !== b.label) await db.books.update(bookId, { label: next, updated_at: now() })
  }
}

export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id)
}

export async function clearSessions(): Promise<void> {
  await db.sessions.clear()
}
