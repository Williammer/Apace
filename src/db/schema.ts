import Dexie, { type EntityTable } from 'dexie'
import { v7 as uuid } from 'uuid'
import { cjkRatio } from '../lib/units'
import type { Mode } from '../lib/cfg'
import type { ThemeFam } from '../lib/theme'
import type { ReaderBlock } from '@apace/ds'

// Day-0 sync-ready fields (wayfinder data-model decision): uuid v7 primary keys, updated_at, deleted_at, nullable user_id.
// Local deletes stay hard deletes for now; Stage 2 sync switches to tombstones — the schema is already in place.
export interface Book {
  id: string
  title: string
  text: string
  cjk: boolean
  is_sample?: boolean
  label?: string // library label (want-reading / reading / finished / custom), non-indexed
  toc?: { t: string; para: number }[] // TOC anchors (detected at import: EPUB nav / PDF outline / TXT heading patterns, stored as paragraph indexes), non-indexed
  blocks?: ReaderBlock[] // rich render index (EPUB imports); absent = plain book. text stays the trainer's single source of truth — blocks DERIVE it ('\n\n' joins), offsets never change
  created_at: number
  updated_at: number
  deleted_at: null
  user_id: null
}

// Imported image blobs live in their own store: keeps multi-hundred-KB assets out of
// the books table that Library/Reader useLiveQuery over (IndexedDB writes whole records)
interface BookAsset {
  id: string
  book_id: string
  type: string
  data: Blob
}

// Display form: wrap in 《》 unless the title already carries them (some EPUB/PDF titles do)
export const bookTitle = (t: string): string =>
  t.includes('《') ? t : `《${t}》`
export interface SessionRec {
  id: string
  book_id: string
  mode: Mode
  wpm: number
  units: number
  duration_ms: number
  rating: number | null
  comp?: number // post-reading comprehension score 0–100, nullable: no quiz taken
  finished_at: number
  updated_at: number
  deleted_at: null
  user_id: null
  theme_fam?: ThemeFam // UI theme family during the session (v3: light/dark is a first-class dimension)
  theme_mode?: 'light' | 'dark' // nullable: added later, older records lack it
}
interface Progress {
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
  book_assets: EntityTable<BookAsset, 'id'>
}

db.version(1).stores({
  books: 'id, created_at, updated_at',
  sessions: 'id, book_id, finished_at, updated_at',
  progress: 'id, &book_id, updated_at',
})
// v2 (additive): imported image blobs — old books simply have blocks === undefined
db.version(2).stores({
  book_assets: 'id, book_id',
})

const now = () => Date.now()

export async function addBook(b: {
  title: string
  text: string
  is_sample?: boolean
  toc?: { t: string; para: number }[]
  blocks?: ReaderBlock[]
}): Promise<Book> {
  const book: Book = {
    id: uuid(),
    title: b.title,
    text: b.text,
    cjk: cjkRatio(b.text) > 0.3,
    is_sample: b.is_sample,
    toc: b.toc,
    blocks: b.blocks,
    created_at: now(),
    updated_at: now(),
    deleted_at: null,
    user_id: null,
  }
  await db.books.add(book)
  return book
}

// Deleting a book cascades to its sessions, progress and image assets (reading-record semantics decision)
export async function deleteBookCascade(bookId: string): Promise<void> {
  await db.transaction(
    'rw',
    db.books,
    db.sessions,
    db.progress,
    db.book_assets,
    async () => {
      await db.books.delete(bookId)
      await db.sessions.where('book_id').equals(bookId).delete()
      await db.progress.where('book_id').equals(bookId).delete()
      await db.book_assets.where('book_id').equals(bookId).delete()
    },
  )
}

export async function recordSession(
  book: Book,
  mode: Mode,
  wpm: number,
  units: number,
  durationMs: number,
  theme: { fam: ThemeFam; mode: 'light' | 'dark' },
): Promise<SessionRec> {
  const rec: SessionRec = {
    id: uuid(),
    book_id: book.id,
    mode,
    wpm,
    units,
    duration_ms: durationMs,
    rating: null,
    finished_at: now(),
    updated_at: now(),
    deleted_at: null,
    user_id: null,
    theme_fam: theme.fam,
    theme_mode: theme.mode,
  }
  await db.sessions.add(rec)
  return rec
}

export async function rateSession(id: string, rating: number): Promise<void> {
  await db.sessions.update(id, { rating, updated_at: now() })
}

// Comprehension score backfill (called after a training finish or a companion-reading settlement quiz)
export async function setSessionComp(id: string, comp: number): Promise<void> {
  await db.sessions.update(id, { comp, updated_at: now() })
}

// Library edits: title / label
export async function updateBook(
  id: string,
  patch: { title?: string; label?: string },
): Promise<void> {
  await db.books.update(id, { ...patch, updated_at: now() })
}

export async function saveProgress(
  bookId: string,
  unitOffset: number,
  totalUnits: number,
  mode: Mode,
): Promise<void> {
  await db.transaction('rw', db.progress, db.books, async () => {
    const ex = await db.progress.where('book_id').equals(bookId).first()
    if (ex) {
      await db.progress.update(ex.id, {
        unit_offset: unitOffset,
        total_units: totalUnits,
        mode,
        updated_at: now(),
      })
    } else {
      await db.progress.add({
        id: uuid(),
        book_id: bookId,
        unit_offset: unitOffset,
        total_units: totalUnits,
        mode,
        updated_at: now(),
        deleted_at: null,
        user_id: null,
      })
    }
    // Auto state transitions: any progress -> reading; finished -> read. Only preset states are taken over (want-reading/reading/unlabeled); custom labels untouched, finished never regresses
    const b = await db.books.get(bookId)
    if (b && (b.label == null || b.label === '想读' || b.label === '在读')) {
      const next =
        totalUnits > 0 && unitOffset >= totalUnits
          ? '已读'
          : unitOffset > 0
            ? '在读'
            : b.label
      if (next !== b.label)
        await db.books.update(bookId, { label: next, updated_at: now() })
    }
  })
}

export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id)
}

export async function clearSessions(): Promise<void> {
  await db.sessions.clear()
}
