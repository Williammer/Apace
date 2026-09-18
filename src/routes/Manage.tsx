import { useNavigate } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { List, UndoToast } from '@apace/ds'
import {
  bookTitle,
  clearSessions,
  db,
  deleteSession,
  type Book,
  type SessionRec,
} from '../db/schema'
import { MODES } from '../lib/modes'
import { AppTopBar } from '../chrome'
import { useUndoStack } from '../lib/undo'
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
  const bookTitleById = (id: string) => {
    const t = books.find((b) => b.id === id)?.title
    return t ? bookTitle(t) : '（已删除）'
  }

  const { setUndos, note, undoAll } = useUndoStack()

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
      <AppTopBar path="/manage" />

      <div className="vc-card">
        <h2>阅读记录</h2>
        <div className="sub">
          训练与伴读的历史保存在本机浏览器；删除后 6 秒内可撤销
        </div>
        <List
          dense
          headline={
            <>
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
            </>
          }
          rows={sessions.slice(0, 50)}
          rowKey={(r) => r.id}
          main={(r) => (
            <>
              {fmtAt(r.finished_at)} · {trunc(bookTitleById(r.book_id), 10)} ·{' '}
              {MODES[r.mode].name} · {r.wpm}/分
              {r.comp != null ? ` · 理解 ${r.comp}%` : ''}
              {r.theme_mode
                ? ` · ${r.theme_mode === 'dark' ? '☾ 暗' : '☀ 亮'}`
                : ''}
              {r.rating ? ` ★${r.rating}` : ''}
            </>
          )}
          action={(r) => (
            <button
              type="button"
              className="del"
              aria-label="删除这条记录"
              onClick={() => removeSession(r)}
            >
              ×
            </button>
          )}
        />
        {sessions.length === 0 && <div className="sub">暂无记录</div>}
      </div>

      {note != null && <UndoToast note={note} onUndo={undoAll} />}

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
