import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  db,
  rateSession,
  recordSession,
  saveProgress,
  type Book,
  type SessionRec,
} from '../db/schema'
import { loadCfg, saveCfg, type Cfg } from '../lib/cfg'
import {
  MODES,
  STATE_LABEL,
  fmtTime,
  unitWord,
  TRAIN_MODES,
} from '../lib/modes'
import { loadTheme, resolvedMode } from '../lib/theme'
import { session } from '../lib/session'
import { renderStage } from '../stage/render'
import { Quiz } from '../components/Quiz'
import { setSessionComp } from '../db/schema'

export function Train() {
  const navigate = useNavigate()
  const { book: bookParam, cont: contParam } = useSearch({ from: '/train' })
  const [cfg, setCfgState] = useState<Cfg>(() => loadCfg())
  // cfgRef mirrors cfg state; setCfg is the only writer and updates it synchronously, so ticks/reconfig see config changes immediately
  const cfgRef = useRef(cfg)
  const [phase, setPhase] = useState<'config' | 'train' | 'done'>('config')
  const [doneRec, setDoneRec] = useState<SessionRec | null>(null)
  const [useCont, setUseCont] = useState(() => contParam === true)
  const [paused, setPaused] = useState(false)
  const [playPop, setPlayPop] = useState(0)
  const [tcfgOpen, setTcfgOpen] = useState(false)

  const books = useLiveQuery(
    () => db.books.orderBy('created_at').reverse().toArray(),
    [],
    undefined,
  )
  const book: Book | undefined = books
    ? (books.find((b) => b.id === bookParam) ??
      books.find((b) => b.id === localStorage.getItem('sr:last')) ??
      books[0])
    : undefined
  const savedProgress = useLiveQuery(
    async () =>
      book ? db.progress.where('book_id').equals(book.id).first() : undefined,
    [book?.id],
    undefined,
  )

  useEffect(() => {
    if (books && !book) void navigate({ to: '/' })
    if (book) localStorage.setItem('sr:last', book.id)
  }, [books, book, navigate])

  function setCfg(patch: Partial<Cfg>) {
    const next = { ...cfgRef.current, ...patch }
    cfgRef.current = next
    setCfgState(next)
    saveCfg(next)
    // Config change mid-training (pause panel): rebuild steps anchored at the unit offset, effective immediately; blackout line capacity recomputed for the new font size
    if (phase === 'train' && session.book) session.reconfig(next, blkCpl(next))
  }

  function start() {
    if (!book) return
    session.prepare(book, cfgRef.current, blkCpl(cfgRef.current))
    const off = useCont ? savedProgress?.unit_offset : undefined
    if (off && off > 0 && off < session.totalUnits()) session.seek(off)
    session.begin()
    setPhase('train')
  }

  // Stable identities: the keydown listener stays registered once per phase instead of per tick render, and the closure stays fresh for the current book
  const exitTrain = useCallback(() => {
    if ((session.state === 'running' || session.state === 'paused') && book) {
      session.pause()
      void saveProgress(
        book.id,
        session.unitOffset(),
        session.totalUnits(),
        session.mode,
      )
    }
    setTcfgOpen(false)
    setPhase('config') // back to the config page (home is only for switching books); progress saved, resume-from-last-position available
  }, [book, setPhase, setTcfgOpen])

  const onToggle = useCallback(() => {
    session.toggle()
    if (session.state === 'running') setTcfgOpen(false) // resuming collapses the config panel
    if (session.state === 'paused' && book) {
      void saveProgress(
        book.id,
        session.unitOffset(),
        session.totalUnits(),
        session.mode,
      )
    }
  }, [book, setTcfgOpen])

  // Skip granularity follows 'one screen' semantics per mode: RSVP a burst / flash a whole group / blackout one step (critique: inconsistent granularity)
  const skipBy = useCallback((dir: 1 | -1) => {
    const c = cfgRef.current
    const n = c.mode === 'rsvp' ? 25 : c.mode === 'flash' ? c.lines : 1
    session.skip(dir * n)
  }, [])

  // Config rows (one shared set for the config page and the pause panel)
  function cfgRows(c: Cfg): React.ReactNode[] {
    const uw = unitWord(book) // unit follows the book: Chinese = chars, English = words (no jargon like 'units')
    const rows: React.ReactNode[] = []
    const row = (
      label: string,
      key: NumKey,
      min: number,
      max: number,
      step: number,
    ) =>
      rows.push(
        <StepRow
          key={label}
          label={label}
          k={key}
          min={min}
          max={max}
          step={step}
          value={c[key]}
          onSet={setCfg}
        />,
      )
    if (c.mode === 'rsvp') {
      row(`速度（${uw}/分钟）`, 'wpm', 50, 9000, 10)
      row(`每次闪视${uw}数`, 'chunk', 1, 16, 1)
      row('字号', 'font', 12, 216, 1)
    }
    if (c.mode === 'flash') {
      row('速度（秒/行）', 'secPerLine', 0.1, 30, 0.1)
      row('同屏行数', 'lines', 1, 15, 1)
      row('每行字数', 'perLine', 4, 100, 1)
      row('字号', 'font', 12, 216, 1)
      row('垂直偏移（px·正上负下）', 'lift', -600, 600, 6)
    }
    if (c.mode === 'blackout') {
      row('切换间隔（秒）', 'exposure', 0.5, 60, 0.1)
      row('正文字号', 'fontBlk', 10, 58, 1)
    }
    return rows
  }

  const stageRef = useRef<HTMLDivElement>(null)
  const progRef = useRef<HTMLElement>(null)
  const stateRef = useRef<HTMLSpanElement>(null)
  const charsRef = useRef<HTMLSpanElement>(null)

  // Training phase: subscribe to the session, write the stage and chrome directly every tick (red line 1); pause/resume are sparse events, so only those go through React state
  useEffect(() => {
    if (phase !== 'train' || !book) return
    const uw = unitWord(book)
    let done = false
    let last = session.state
    const un = session.subscribe(() => {
      const st = session.state
      if (last === 'paused' && st === 'running') setPlayPop((n) => n + 1) // resume signal: one ▶ pop-and-fade
      last = st
      setPaused(st === 'paused') // same-value React renders are skipped; the tick hot path costs nothing
      if (session.state === 'done' && !done) {
        done = true
        const b = book
        void (async () => {
          const mins = Math.max(session.elapsed / 60000, 1 / 60)
          // Light/dark is a first-class dimension: read the current choice on finish (direct loadTheme call avoids a stale value in the subscribe closure)
          const th = loadTheme()
          const rec = await recordSession(
            b,
            session.mode,
            Math.round(session.totalUnits() / mins),
            session.totalUnits(),
            session.elapsed,
            { fam: th.fam, mode: resolvedMode(th) },
          )
          await saveProgress(
            b.id,
            session.totalUnits(),
            session.totalUnits(),
            session.mode,
          )
          setDoneRec(rec)
          setPhase('done')
        })()
        return
      }
      const pct = Math.round(session.progress() * 100)
      if (progRef.current) {
        progRef.current.style.width = pct + '%'
        progRef.current.setAttribute('aria-valuenow', String(pct))
      }
      // Progress readout: units read and percentage written directly per tick (red line 1: no React state)
      if (charsRef.current)
        charsRef.current.textContent = `${session.unitOffset()} / ${session.totalUnits()} ${uw} · ${pct}%`
      if (stateRef.current)
        stateRef.current.textContent = `${STATE_LABEL[session.state]} · 点击中央暂停/继续`
      if (stageRef.current) {
        stageRef.current.style.fontSize = cfgRef.current.font + 'px'
        renderStage(stageRef.current, session, cfgRef.current)
      }
    })
    // Auto-pause when the page hides (background timers get throttled; silent continuation would corrupt the drill)
    const onVis = () => {
      if (document.hidden && session.state === 'running') session.pause()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      un()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [phase, book])

  // Keyboard support (critique H7): Space pause/resume, ←/→ skip, Esc exit-with-save
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.target instanceof HTMLElement &&
      /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
    )
      return
    if (e.code === 'Space') {
      e.preventDefault()
      onToggle()
    } else if (e.key === 'ArrowLeft') skipBy(-1)
    else if (e.key === 'ArrowRight') skipBy(1)
    else if (e.key === 'Escape') exitTrain()
  })
  useEffect(() => {
    if (phase !== 'train') return
    const h = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [phase])

  if (!book) return null

  // ---- Config (flow C, step 2) ----
  if (phase === 'config') {
    const c = cfg
    const contPct =
      savedProgress &&
      savedProgress.unit_offset > 0 &&
      savedProgress.unit_offset < savedProgress.total_units
        ? Math.round(
            (savedProgress.unit_offset /
              Math.max(1, savedProgress.total_units)) *
              100,
          )
        : null

    return (
      <div className="vc-root" key="config">
        <div className="vc-dots">
          <span className="vc-dot on" />
        </div>
        <div className="vc-h">怎么练 · {book.title}</div>
        <div className="vc-card">
          <h2>怎么练？</h2>
          <div className="sub">
            {book.title} · 全文 {book.text.length.toLocaleString()} 字符
          </div>
          <div className="vc-modes">
            {TRAIN_MODES.map((k) => (
              <button
                type="button"
                key={k}
                className={`vc-mode ${c.mode === k ? 'on' : ''}`}
                aria-pressed={c.mode === k}
                onClick={() => setCfg({ mode: k })}
              >
                <b>{MODES[k].name}</b>
                <span>{MODES[k].desc}</span>
              </button>
            ))}
          </div>
          <div className="vc-steps">{cfgRows(c)}</div>
          <div className="vc-modehint">{MODES[c.mode].hint}</div>
          {contPct != null && (
            <div className="vc-contline">
              <label>
                <input
                  type="checkbox"
                  checked={useCont}
                  onChange={(e) => setUseCont(e.target.checked)}
                />
                从上次位置继续（已读 {contPct}%）
              </label>
            </div>
          )}
          <button className="vc-go" onClick={start}>
            开始训练
          </button>
        </div>
        <button
          className="vc-mgmt-toggle"
          onClick={() => void navigate({ to: '/' })}
        >
          ‹ 换一本书
        </button>
      </div>
    )
  }

  // ---- Training (fullscreen stage). The root key distinguishes phases: React would reuse the same-position div and leak the ref-written stage into the config page ----
  if (phase === 'train') {
    const skipWord =
      cfg.mode === 'flash'
        ? '一组'
        : cfg.mode === 'blackout'
          ? '一段'
          : '一段闪视'
    return (
      <div className="vc-train" key="train">
        <div className="vtop">
          <button type="button" className="bk" onClick={exitTrain}>
            ‹ 退出
          </button>
          <span style={{ marginLeft: 'auto' }}>{book.title}</span>
          <span ref={stateRef} style={{ marginLeft: 12 }} aria-live="polite" />
          <span ref={charsRef} className="mono" style={{ marginLeft: 12 }} />
          {paused && (
            <div className="tcfgwrap">
              <button
                type="button"
                className="cfgbtn"
                aria-expanded={tcfgOpen}
                onClick={() => setTcfgOpen((o) => !o)}
              >
                配置
              </button>
              {tcfgOpen && (
                <div className="rd-cfg tcfg" role="group" aria-label="训练配置">
                  <h4>训练配置 · 即时生效</h4>
                  {cfgRows(cfg)}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="vprog">
          <i
            ref={progRef}
            role="progressbar"
            aria-label="阅读进度"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
          />
        </div>
        <div className="vc-zone">
          <button
            type="button"
            className="edge l"
            aria-label={`后退${skipWord}`}
            onClick={(e) => {
              e.stopPropagation()
              e.currentTarget.blur()
              skipBy(-1)
            }}
          >
            ‹
          </button>
          <div
            className="stg"
            ref={stageRef}
            role="button"
            tabIndex={0}
            aria-label="暂停/继续训练"
            onClick={onToggle}
            onKeyDown={(e) => {
              // Space/Enter activate this focused control; stop propagation so the window Space listener doesn't double-fire
              if (e.code === 'Space' || e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                onToggle()
              }
            }}
          />
          <button
            type="button"
            className="edge r"
            aria-label={`前进${skipWord}`}
            onClick={(e) => {
              e.stopPropagation()
              e.currentTarget.blur()
              skipBy(1)
            }}
          >
            ›
          </button>
          {paused && (
            <div className="pzmark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="5" y="4" width="5.5" height="16" rx="2" />
                <rect x="13.5" y="4" width="5.5" height="16" rx="2" />
              </svg>
            </div>
          )}
          {playPop > 0 && (
            <div
              key={playPop}
              className="plpop"
              aria-hidden="true"
              onAnimationEnd={() => setPlayPop(0)}
            >
              <svg viewBox="0 0 24 24">
                <path d="M8 5.1v13.8c0 .8.9 1.3 1.6.9l10.8-6.9c.6-.4.6-1.4 0-1.8L9.6 4.2C8.9 3.8 8 4.3 8 5.1z" />
              </svg>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ---- Result ----
  return (
    <Result
      key={doneRec?.id ?? 'none'}
      rec={doneRec}
      book={book}
      unit={unitWord(book)}
      onAgain={() => {
        session.restart(book, cfgRef.current)
        setPhase('train')
      }}
      onSwap={() => void navigate({ to: '/' })}
    />
  )
}

type NumKey = Exclude<keyof Cfg, 'mode'>

// Blackout line capacity: stage width = min(80vw, 42em) (vc-zone 10vw x2 padding + blkpage max-width); computed directly since the config phase has no DOM
function blkCpl(c: Cfg): number {
  return Math.floor(Math.min((0.8 * window.innerWidth) / c.fontBlk, 42))
}

function fmtNum(v: number): string {
  return String(+(+v).toFixed(2))
}

// Stepper: +/- buttons for small steps + a middle input for arbitrary values (commit on Enter/blur, out-of-range values clamp back)
function StepRow({
  label,
  k,
  min,
  max,
  step,
  value,
  onSet,
}: {
  label: string
  k: NumKey
  min: number
  max: number
  step: number
  value: number
  onSet: (patch: Partial<Cfg>) => void
}) {
  // txt is derived from the value prop unless the user is mid-edit (edit = raw input text, null = not editing) — a derived value can't be clobbered by prop changes mid-edit, so no sync effect is needed
  const [edit, setEdit] = useState<string | null>(null)
  const txt = edit ?? fmtNum(value)
  const clamp = (v: number) => Math.min(max, Math.max(min, +(+v).toFixed(2)))
  const bump = (d: number) =>
    onSet({ [k]: clamp(value + d * step) } as Partial<Cfg>)
  const commit = () => {
    const v = parseFloat(txt)
    if (Number.isFinite(v)) onSet({ [k]: clamp(v) } as Partial<Cfg>)
    setEdit(null)
  }
  return (
    <div className="vc-steprow">
      <span>{label}</span>
      <div className="ctr">
        <button
          type="button"
          aria-label={`减少${label}`}
          onClick={() => bump(-1)}
        >
          −
        </button>
        <input
          className="val"
          type="text"
          inputMode="decimal"
          aria-label={label}
          value={txt}
          onChange={(e) => setEdit(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        <button
          type="button"
          aria-label={`增加${label}`}
          onClick={() => bump(1)}
        >
          +
        </button>
      </div>
    </div>
  )
}

function Result({
  rec,
  book,
  unit,
  onAgain,
  onSwap,
}: {
  rec: SessionRec | null
  book: Book
  unit: string
  onAgain: () => void
  onSwap: () => void
}) {
  const [rating, setRating] = useState<number | null>(rec?.rating ?? null)
  const [quizOpen, setQuizOpen] = useState(false)
  const [comp, setComp] = useState<number | null>(rec?.comp ?? null)
  if (!rec) return null
  return (
    <div className="vc-root">
      <div className="vc-dots">
        <span className="vc-dot on" />
      </div>
      <div className="vc-h">阅读完成</div>
      <div className="vc-card vc-res">
        <div className="big">{rec.wpm}</div>
        <div className="cap">{unit}/分钟</div>
        <div className="row">
          <span>
            <b>{fmtTime(rec.duration_ms)}</b>用时
          </span>
          <span>
            <b>{rec.units}</b>总量 {unit}
          </span>
          <span>
            <b>{MODES[rec.mode].name}</b>模式
          </span>
          {rec.theme_mode && (
            <span>
              <b>{rec.theme_mode === 'dark' ? '☾' : '☀'}</b>
              {rec.theme_mode === 'dark' ? '暗' : '亮'}色训练
            </span>
          )}
        </div>
        <div className="star-label">还记得多少？</div>
        <div className="star-sub">为刚读内容的回忆质量打分，只记给你自己看</div>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="stars" role="radiogroup" aria-label="回忆质量评分">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} 星`}
                className={rating != null && rating >= n ? 'on' : ''}
                onClick={() => {
                  setRating(n)
                  void rateSession(rec.id, n)
                }}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        <span className="sr-only" role="status">
          {rating != null ? `已评 ${rating} 星` : ''}
        </span>

        <div className="vc-quizzone">
          <div className="star-label">理解测验</div>
          <div className="star-sub">
            从原文取三道词句回忆题，得分会记入本次记录
          </div>
          {comp != null && !quizOpen && (
            <p className="vc-comp mono" role="status">
              本次理解率 {comp}%
            </p>
          )}
          {!quizOpen && (
            <button
              type="button"
              className="vc-go-sm"
              onClick={() => {
                setComp(null)
                setQuizOpen(true)
              }}
            >
              {comp != null ? '再测一次' : '做理解测验'}
            </button>
          )}
          {quizOpen && (
            <Quiz
              text={book.text}
              cjk={book.cjk}
              onScore={(pct) => {
                void setSessionComp(rec.id, pct)
                setComp(pct)
                setQuizOpen(false)
              }}
            />
          )}
        </div>

        <div className="btns">
          <button type="button" className="again" onClick={onAgain}>
            再来一遍
          </button>
          <button type="button" className="swap" onClick={onSwap}>
            换一本书
          </button>
        </div>
      </div>
    </div>
  )
}
