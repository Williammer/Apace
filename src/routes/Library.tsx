import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, deleteBookCascade, updateBook, type Book } from '../db/schema'
import { importFile } from '../lib/import'
import { TopBar } from '../components/TopBar'
import { Rail } from '../components/Rail'
import { useScrollLit } from '../components/useScrollLit'
import { graphemes } from '../lib/graphemes'

const PRESETS = ['想读', '在读', '已读']
const trunc = (s: string, n = 16) => {
  const g = graphemes(s)
  return g.length > n ? g.slice(0, n).join('') + '…' : s
}

// Merged status display: label and progress never fight (reading 42% / finished / want-reading / custom-label 42%)
function statusOf(label: string | undefined, pct: number | null): string {
  if (label === '已读' || pct === 100) return '已读'
  if (label === '在读') return pct != null ? `在读 ${pct}%` : '在读'
  const base = label ?? ''
  const pctPart = pct != null ? ` ${pct}%` : ''
  return `${base}${pctPart}`.trim()
}

// Inline icons (feather strokes, currentColor follows the button)
function Ico({ d, poly }: { d?: string[]; poly?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {poly && <polygon points={poly} />}
      {d?.map((p, i) => (
        <path key={i} d={p} />
      ))}
    </svg>
  )
}

// Library (v3-light layout): import CTA + label filters + inline edit/delete
export function Library() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const lit = useScrollLit()
  const [importing, setImporting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [justImported, setJustImported] = useState<
    { id: string; title: string; chars: number }[]
  >([])
  const [filter, setFilter] = useState<string>('all')
  const [editing, setEditing] = useState<{
    id: string
    title: string
    label: string
  } | null>(null)
  const [undos, setUndos] = useState<{ label: string; restore: () => void }[]>(
    [],
  )

  const books = useLiveQuery(
    () => db.books.orderBy('created_at').reverse().toArray(),
    [],
    [] as Book[],
  )
  const progresses = useLiveQuery(() => db.progress.toArray(), [], [])
  const pctOf = (id: string) => {
    const p = progresses.find((x) => x.book_id === id)
    return p && p.total_units
      ? Math.min(100, Math.round((p.unit_offset / p.total_units) * 100))
      : null
  }

  useEffect(() => {
    if (!undos.length) return
    const t = setTimeout(() => setUndos([]), 6000)
    return () => clearTimeout(t)
  }, [undos])

  async function onFiles(files: File[]) {
    setError(null)
    setJustImported([])
    const ok: { id: string; title: string; chars: number }[] = []
    const errs: string[] = []
    for (const f of files) {
      try {
        setImporting(`${f.name}：读取文件…`)
        const book = await importFile(f, (msg) =>
          setImporting(`${f.name}：${msg}`),
        )
        await updateBook(book.id, { label: '想读' })
        ok.push({ id: book.id, title: book.title, chars: book.text.length })
      } catch (e) {
        errs.push(`${f.name}：${e instanceof Error ? e.message : '解析失败'}`)
      }
    }
    setImporting(null)
    if (errs.length) setError(errs.join('；'))
    if (ok.length) setJustImported(ok)
  }

  // Same as Manage: delete executes immediately + a 6-second undo window (the closure holds the only copy of the book text; a stack prevents overwrites)
  async function removeBook(b: Book) {
    const [recs, prog] = await Promise.all([
      db.sessions.where('book_id').equals(b.id).toArray(),
      db.progress.where('book_id').equals(b.id).toArray(),
    ])
    const hadLast = localStorage.getItem('sr:last') === b.id
    await deleteBookCascade(b.id)
    if (hadLast) localStorage.removeItem('sr:last')
    setUndos((u) => [
      ...u,
      {
        label: `已删除《${trunc(b.title)}》及 ${recs.length} 条记录`,
        restore: () => {
          void db
            .transaction('rw', db.books, db.sessions, db.progress, async () => {
              await db.books.add(b)
              if (recs.length) await db.sessions.bulkAdd(recs)
              if (prog.length) await db.progress.bulkAdd(prog)
            })
            .then(() => {
              if (hadLast) localStorage.setItem('sr:last', b.id)
            })
        },
      },
    ])
  }

  async function saveEdit() {
    if (!editing) return
    const title = editing.title.trim()
    if (title)
      await updateBook(editing.id, {
        title,
        label: editing.label.trim() || undefined,
      })
    setEditing(null)
  }

  const customs = [
    ...new Set(
      books
        .map((b) => b.label)
        .filter((l): l is string => !!l && !PRESETS.includes(l)),
    ),
  ]
  const chips = [
    { key: 'all', label: `全部 ${books.length}` },
    ...[...PRESETS, ...customs].map((l) => ({
      key: l,
      label: `${l} ${books.filter((b) => b.label === l).length}`,
    })),
  ]
  const shown = (
    filter === 'all' ? books : books.filter((b) => b.label === filter)
  )
    // Recently read first: sorted by latest progress updated_at; untouched books fall back to import time, newest first
    .map((b) => ({
      b,
      at: progresses.find((p) => p.book_id === b.id)?.updated_at ?? 0,
    }))
    .sort((x, y) => y.at - x.at || y.b.created_at - x.b.created_at)
    .map((x) => x.b)
  const allLabels = [
    ...new Set([
      ...PRESETS,
      ...books.map((b) => b.label).filter((l): l is string => !!l),
    ]),
  ]

  return (
    <div
      className="vc-root rail-on"
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        if (e.dataTransfer.files.length)
          void onFiles(Array.from(e.dataTransfer.files))
      }}
    >
      <Rail lit={lit} />
      <TopBar />

      <button
        type="button"
        className={`lib-imp${dragOver ? ' over' : ''}`}
        onClick={() => fileRef.current?.click()}
      >
        <b>导入本地书籍</b>
        <span className="sub">点按或拖入文件 · 也可是整个文件夹</span>
        <span className="fmts mono" aria-hidden="true">
          PDF · EPUB · TXT
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.epub,.txt"
        multiple
        hidden
        onChange={(e) => {
          const files = e.target.files
          if (files?.length) void onFiles(Array.from(files))
          e.target.value = ''
        }}
      />
      <p className="lib-priv sub">书文件只在本地解析，从不上传。</p>

      {importing && (
        <div className="vc-card vc-load" role="status">
          正在解析：{importing}
        </div>
      )}
      {justImported.length > 0 && (
        <div className="vc-card">
          <h2>已导入 {justImported.length} 本</h2>
          {justImported.map((b) => (
            <button
              type="button"
              key={b.id}
              className="vc-imp-row"
              onClick={() => {
                localStorage.setItem('sr:last', b.id)
                void navigate({ to: '/train', search: { book: b.id } })
              }}
            >
              <span>
                <b>{b.title}</b>
                <span>{b.chars.toLocaleString()} 字符</span>
              </span>
              <span className="go">开始训练 ›</span>
            </button>
          ))}
        </div>
      )}
      {error && (
        <div
          className="vc-err"
          role="alert"
          tabIndex={0}
          onClick={() => setError(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setError(null)
            }
          }}
        >
          {error}（点击关闭）
        </div>
      )}

      <div className="labrow" role="group" aria-label="标签筛选">
        {chips.map((c) => (
          <button
            type="button"
            key={c.key}
            className={filter === c.key ? 'on' : ''}
            aria-pressed={filter === c.key}
            onClick={() => setFilter(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <datalist id="lib-labels">
        {allLabels.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>

      {shown.length === 0 && (
        <div className="sub" style={{ padding: '18px 0' }}>
          这个标签下还没有书
        </div>
      )}
      {shown.map((b) => {
        const pct = pctOf(b.id)
        return editing?.id === b.id ? (
          <div className="book edit" key={b.id}>
            <input
              value={editing.title}
              aria-label="书名"
              className="ed-title"
              onChange={(e) =>
                setEditing({ ...editing, title: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') void saveEdit()
              }}
            />
            <input
              value={editing.label}
              aria-label="标签"
              className="ed-label"
              list="lib-labels"
              placeholder="想读 / 在读 / 已读 / 自定义（清空即无标签）"
              onChange={(e) =>
                setEditing({ ...editing, label: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') void saveEdit()
              }}
            />
            <div className="acts">
              <button
                type="button"
                className="go"
                onClick={() => void saveEdit()}
              >
                保存
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setEditing(null)}
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <div className="book" key={b.id}>
            <div className="bi">
              <b>{b.title}</b>
              <span className="meta mono">
                {b.is_sample ? '样例' : '导入'} ·{' '}
                {b.text.length.toLocaleString()} 字符
                {(() => {
                  const st = statusOf(b.label, pct)
                  return st ? ` · ${st}` : ''
                })()}
              </span>
            </div>
            <div className="acts">
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('sr:last', b.id)
                  void navigate({ to: '/train', search: { book: b.id } })
                }}
              >
                <Ico poly="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                训练
              </button>
              <button
                type="button"
                onClick={() =>
                  void navigate({ to: '/read', search: { book: b.id } })
                }
              >
                <Ico
                  d={[
                    'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z',
                    'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
                  ]}
                />
                阅读
              </button>
              <button
                type="button"
                aria-label={`编辑《${trunc(b.title, 10)}》`}
                onClick={() =>
                  setEditing({ id: b.id, title: b.title, label: b.label ?? '' })
                }
              >
                <Ico
                  d={[
                    'M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z',
                  ]}
                />
                编辑
              </button>
              <button
                type="button"
                className="del"
                aria-label={`删除《${trunc(b.title, 10)}》`}
                onClick={() => void removeBook(b)}
              >
                <Ico
                  d={[
                    'M3 6h18',
                    'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
                  ]}
                />
                删除
              </button>
            </div>
          </div>
        )
      })}

      {undos.length > 0 && (
        <div className="vc-undo" role="status">
          <span>
            {undos[undos.length - 1].label}
            {undos.length > 1 ? `（共 ${undos.length} 项，将全部撤销）` : ''}
          </span>
          <button
            type="button"
            onClick={() => {
              undos.forEach((x) => x.restore())
              setUndos([])
            }}
          >
            撤销
          </button>
        </div>
      )}
    </div>
  )
}
