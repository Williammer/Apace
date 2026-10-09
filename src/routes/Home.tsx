import { lazy, Suspense } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, SessionStats, useScrollLit } from '@apace/ds'
import { db, bookTitle, type Book, type SessionRec } from '../db/schema'
import { MODES } from '../lib/modes'
import { bandFor } from '../lib/analysis'
import { AppRail, AppTopBar } from '../chrome'

const DesignPrototype = import.meta.env.DEV
  ? lazy(() => import('./DesignSystem.prototype'))
  : null

// Training desk (v3-light layout): today's plan -> last six sessions -> materials
export function Home() {
  const navigate = useNavigate()
  const { variant } = useSearch({ from: '/' })
  const lit = useScrollLit()

  const books = useLiveQuery(
    () => db.books.orderBy('created_at').reverse().toArray(),
    [],
    [] as Book[],
  )
  const progresses = useLiveQuery(
    () => db.progress.orderBy('updated_at').reverse().toArray(),
    [],
    [],
  )
  const sessions = useLiveQuery(
    () => db.sessions.orderBy('finished_at').reverse().toArray(),
    [],
    [] as SessionRec[],
  )

  const cont = progresses.find(
    (p) => p.unit_offset > 0 && p.unit_offset < p.total_units,
  )
  const contBook = cont ? books.find((b) => b.id === cont.book_id) : undefined
  const rx =
    contBook ??
    books.find((b) => b.id === localStorage.getItem('sr:last')) ??
    books[0]

  function goTrain(bookId: string, cont2 = false) {
    localStorage.setItem('sr:last', bookId)
    void navigate({
      to: '/train',
      search: cont2 ? { book: bookId, cont: true } : { book: bookId },
    })
  }

  const rxLast = sessions.find((s) => rx && s.book_id === rx.id)
  const [lo, hi] = rx ? bandFor(rx.cjk) : [300, 500]
  const rxUnit = rx?.cjk === false ? '词' : '字'

  if (DesignPrototype && variant) {
    return (
      <Suspense fallback={<p role="status">正在打开设计原型…</p>}>
        <DesignPrototype variant={variant} books={books} sessions={sessions} />
      </Suspense>
    )
  }

  return (
    <div className="vc-root rail-on">
      <AppRail lit={lit} />
      <AppTopBar path="/" />

      {rx && (
        <div className="rx">
          <h2>今日处方</h2>
          <p className="sub">
            {bookTitle(rx.title)}
            {contBook
              ? ` · 继续已读 ${Math.round((cont!.unit_offset / Math.max(1, cont!.total_units)) * 100)}% · ${MODES[cont!.mode].name}`
              : ` · ${rx.label ?? '待读'} · 全新开始`}
          </p>
          <div className="body">
            <div className="datum">
              <b className="mono">{lo}</b>
              <span>下限 {rxUnit}/分</span>
            </div>
            <div className="datum">
              <b className="mono">{hi}</b>
              <span>上限 {rxUnit}/分</span>
            </div>
            <div className="datum">
              <b className="mono">
                {rxLast
                  ? rxLast.comp != null
                    ? `${rxLast.comp}%`
                    : rxLast.wpm
                  : '—'}
              </b>
              <span>
                {rxLast
                  ? rxLast.comp != null
                    ? '上次理解率'
                    : `上次速度 ${rxUnit}/分`
                  : '尚无记录'}
              </span>
            </div>
            <div className="go">
              <Button
                variant="primary"
                inline
                onClick={() => goTrain(rx.id, !!contBook)}
              >
                {contBook ? '继续训练' : '开始训练'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <SessionStats
        sessions={sessions}
        books={books}
        onAllRecords={() => void navigate({ to: '/manage' })}
      />

      <section className="vc-sect">
        <h3>材料</h3>
        <div className="mats">
          {books.slice(0, 4).map((b) => {
            const p = progresses.find((x) => x.book_id === b.id)
            const pct =
              p && p.total_units
                ? Math.round((p.unit_offset / p.total_units) * 100)
                : null
            return (
              <button type="button" key={b.id} onClick={() => goTrain(b.id)}>
                <span className="t">{bookTitle(b.title)}</span>
                <span className="m mono">
                  {pct != null
                    ? pct >= 100
                      ? '已读完'
                      : `${pct}% · 进行中`
                    : (b.label ?? '未开始')}
                </span>
              </button>
            )
          })}
        </div>
        <p className="mats-more">
          <button
            type="button"
            onClick={() => void navigate({ to: '/library' })}
          >
            <span>书库 · 导入与管理</span>
            <i aria-hidden="true">›</i>
          </button>
        </p>
      </section>
    </div>
  )
}
