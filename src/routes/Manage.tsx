import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  clearSessions,
  db,
  deleteSession,
  type Book,
  type SessionRec,
} from '../db/schema'
import { MODES } from '../lib/modes'
import { TopBar } from '../components/TopBar'
import { graphemes } from '../lib/graphemes'

const trunc = (s: string, n = 14) => {
  const g = graphemes(s)
  return g.length > n ? g.slice(0, n).join('') + '…' : s
}
const fmtAt = (ms: number) =>
  new Date(ms).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// Records page: training / companion-reading history (book CRUD lives in the library)
export function Manage() {
  const navigate = useNavigate()
  const books = useLiveQuery(() => db.books.toArray(), [], [] as Book[])
  const sessions = useLiveQuery(
    () => db.sessions.orderBy('finished_at').reverse().toArray(),
    [],
    [] as SessionRec[],
  )
  const bookTitle = (id: string) =>
    books.find((b) => b.id === id)?.title ?? '（已删除）'

  // Delete safety: immediate execution + a 6-second undo window beats an interrupting confirmation dialog
  const [undos, setUndos] = useState<{ label: string; restore: () => void }[]>(
    [],
  )
  useEffect(() => {
    if (!undos.length) return
    const t = setTimeout(() => setUndos([]), 6000)
    return () => clearTimeout(t)
  }, [undos])

  async function clearAll() {
    const all = await db.sessions.toArray()
    await clearSessions()
    setUndos((u) => [
      ...u,
      {
        label: `已清空 ${all.length} 条训练记录`,
        restore: () => void db.sessions.bulkAdd(all),
      },
    ])
  }

  function removeSession(r: SessionRec) {
    void deleteSession(r.id).then(() =>
      setUndos((u) => [
        ...u,
        { label: '已删除一条记录', restore: () => void db.sessions.add(r) },
      ]),
    )
  }

  return (
    <div className="vc-root">
      <TopBar />

      <div className="vc-card">
        <h2>阅读记录</h2>
        <div className="sub">
          训练与伴读的历史保存在本机浏览器；删除后 6 秒内可撤销
        </div>
        <div className="vc-mrow vc-mrow-h">
          <b>全部记录{sessions.length ? `（${sessions.length}）` : ''}</b>
          {sessions.length > 0 && (
            <button
              type="button"
              className="del"
              onClick={() => void clearAll()}
            >
              清空全部
            </button>
          )}
        </div>
        {sessions.length === 0 && <div className="sub">暂无记录</div>}
        {sessions.slice(0, 50).map((r) => (
          <div className="vc-mrow" key={r.id} style={{ fontSize: '12.5px' }}>
            <span className="dim">
              {fmtAt(r.finished_at)} · {trunc(bookTitle(r.book_id), 10)} ·{' '}
              {MODES[r.mode].name} · {r.wpm}/分
              {r.comp != null ? ` · 理解 ${r.comp}%` : ''}
              {r.theme_mode
                ? ` · ${r.theme_mode === 'dark' ? '☾ 暗' : '☀ 亮'}`
                : ''}
              {r.rating ? ` ★${r.rating}` : ''}
            </span>
            <button
              type="button"
              className="del"
              aria-label="删除这条记录"
              onClick={() => removeSession(r)}
            >
              ×
            </button>
          </div>
        ))}
      </div>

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

      <button
        type="button"
        className="vc-mgmt-toggle"
        onClick={() => void navigate({ to: '/' })}
      >
        ‹ 返回
      </button>
    </div>
  )
}
