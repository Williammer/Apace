import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  bookTitle,
  db,
  rateSession,
  recordSession,
  saveProgress,
  type Book,
  type SessionRec,
} from '../db/schema'
import { loadCfg, saveCfg, type Cfg } from '../lib/cfg'
import { paraUnitOffset, startOffset, unitLen } from '../lib/units'
import {
  MODES,
  STATE_LABEL,
  fmtTime,
  unitWord,
  TRAIN_MODES,
} from '../lib/modes'
import { loadTheme, resolvedMode } from '../lib/theme'
import { session } from '../lib/session'
import { renderStage, updateGuide } from '../stage/render'
import {
  Button,
  CheckRow,
  ModeCard,
  ModeCardGroup,
  Quiz,
  Select,
  StarRating,
  StepRow,
  TrainerConfig,
  TrainerResult,
  TrainerStage,
} from '@apace/ds'
import { setSessionComp } from '../db/schema'

export function Train() {
  const navigate = useNavigate()
  const { book: bookParam, cont: contParam } = useSearch({ from: '/train' })
  const [cfg, setCfgState] = useState<Cfg>(() => loadCfg())
  // cfgRef mirrors cfg state; setCfg is the only writer and updates it synchronously, so ticks/reconfig see config changes immediately
  const cfgRef = useRef(cfg)
  const [phase, setPhase] = useState<'config' | 'train' | 'done'>('config')
  const [doneRec, setDoneRec] = useState<SessionRec | null>(null)
  const [startSel, setStartSel] = useState(() =>
    contParam === true ? 'cont' : 'start',
  ) // 'start' from the beginning · 'cont' saved position · chapter index (empty-string values are not Select-compatible)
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

  // Tab title carries the book while training for easy tab identification; restored on leave
  useEffect(() => {
    if (!book) return
    const prev = document.title
    document.title = `${bookTitle(book.title)} · Apace 十行`
    return () => {
      document.title = prev
    }
  }, [book])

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
    const off = startOffset(
      book.text,
      book.toc,
      startSel !== 'start' && startSel !== 'cont' ? Number(startSel) : null,
      startSel === 'cont',
      savedProgress?.unit_offset,
    )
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
      hint?: string,
    ) =>
      rows.push(
        <StepRow
          key={label}
          label={label}
          min={min}
          max={max}
          step={step}
          value={c[key]}
          onSet={(v) => setCfg({ [key]: v } as Partial<Cfg>)}
          hint={hint}
        />,
      )
    const check = (label: string, k: 'blkGuide' | 'blkDim', hint?: string) =>
      rows.push(
        <CheckRow
          key={label}
          label={label}
          checked={c[k]}
          onCheck={(v) => setCfg({ [k]: v } as Partial<Cfg>)}
          hint={hint}
        />,
      )
    const liftHint =
      '舞台整体的垂直位置：正值上移、负值下移（6px 步进）。逐词快闪与行组闪视共用同一个值，一起变化。'
    if (c.mode === 'rsvp') {
      row(`速度（${uw}/分钟）`, 'wpm', 50, 9000, 10, MODES.rsvp.hint)
      row(
        `每次闪视${uw}数`,
        'chunk',
        1,
        16,
        1,
        `一次闪现的${uw}数：1 为严格逐${uw}，加大后变成小块闪视。`,
      )
      row('字号', 'font', 12, 216, 1)
      row('垂直偏移（px·正上负下）', 'lift', -600, 600, 6, liftHint)
    }
    if (c.mode === 'flash') {
      row('速度（秒/行）', 'secPerLine', 0.1, 30, 0.1, MODES.flash.hint)
      row(
        '同屏行数',
        'lines',
        1,
        15,
        1,
        '整组一起翻页：行数越多，一眼要吞下的信息越多。',
      )
      row('每行字数', 'perLine', 4, 100, 1)
      row('字号', 'font', 12, 216, 1)
      row('垂直偏移（px·正上负下）', 'lift', -600, 600, 6, liftHint)
    }
    if (c.mode === 'blackout') {
      row('切换间隔（秒）', 'exposure', 0.5, 60, 0.1, MODES.blackout.hint)
      row('正文字号', 'fontBlk', 10, 58, 1)
      check(
        '逐词高亮引导',
        'blkGuide',
        '当前段的词在整个切换间隔内匀速点亮（速度由间隔与段长自动换算）；暂停时冻结。',
      )
      check(
        '已读段落涂黑',
        'blkDim',
        '开启（默认）：已读段落整段以色带隐去。关闭：已读段落保持正常显示。',
      )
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
        // scaleX fill: compositor-only, no layout on the per-tick hot path (red line 3)
        progRef.current.style.transform = `scaleX(${session.progress()})`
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
    // Word-by-word guide (blackout): the highlight moves between ticks — incremental class flips only,
    // never a stage rebuild (rebuilding every 100ms destroyed DOM nodes under the cursor and ate clicks)
    const guide = setInterval(() => {
      const c = cfgRef.current
      if (
        c.mode === 'blackout' &&
        c.blkGuide &&
        session.state === 'running' &&
        stageRef.current
      )
        updateGuide(stageRef.current, session, c)
    }, 100)
    return () => {
      un()
      clearInterval(guide)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [phase, book])

  // Keyboard support (critique H7): Space pause/resume, ←/→ skip, Esc exit-with-save.
  // Focused buttons keep their own keys (Space on a stepper +/- or edge skip must
  // activate that button, not the global pause) — BUTTON joins the exclusions.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.target instanceof HTMLElement &&
      /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)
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
      <TrainerConfig
        key="config"
        heading={`怎么练 · ${bookTitle(book.title)}`}
        cardTitle="怎么练？"
        cardSub={`${bookTitle(book.title)} · 全文 ${book.text.length.toLocaleString()} 字符`}
        onStart={start}
        footer={
          <button
            className="vc-mgmt-toggle"
            onClick={() => void navigate({ to: '/' })}
          >
            ‹ 换一本书
          </button>
        }
      >
        <ModeCardGroup
          value={c.mode}
          onValue={(v) => setCfg({ mode: v as Cfg['mode'] })}
        >
          {TRAIN_MODES.map((k) => (
            <ModeCard
              key={k}
              value={k}
              title={MODES[k].name}
              desc={MODES[k].desc}
            />
          ))}
        </ModeCardGroup>
        <div className="vc-steps">{cfgRows(c)}</div>
        {(contPct != null || (book.toc && book.toc.length >= 2)) && (
          <div className="vc-contline">
            <label>
              开始位置
              <Select
                ariaLabel="开始位置"
                value={startSel}
                onValue={setStartSel}
                options={[
                  { value: 'start', label: '从头开始' },
                  ...(contPct != null
                    ? [
                        {
                          value: 'cont',
                          label: `从上次位置继续（已读 ${contPct}%）`,
                        },
                      ]
                    : []),
                  ...(book.toc ?? []).map((e, i) => {
                    const pct = Math.round(
                      (paraUnitOffset(book.text, e.para) /
                        Math.max(1, unitLen(book.text))) *
                        100,
                    )
                    return { value: String(i), label: `${e.t}（${pct}%）` }
                  }),
                ]}
              />
            </label>
          </div>
        )}
      </TrainerConfig>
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
      <TrainerStage
        key="train"
        onExit={exitTrain}
        title={bookTitle(book.title)}
        stageRef={stageRef}
        progRef={progRef}
        stateRef={stateRef}
        charsRef={charsRef}
        paused={paused}
        playPop={playPop}
        onPlayPopEnd={() => setPlayPop(0)}
        onSkip={skipBy}
        onToggleStage={onToggle}
        skipWord={skipWord}
        tcfgOpen={tcfgOpen}
        onToggleTcfg={() => setTcfgOpen((o) => !o)}
        tcfg={
          <>
            <h4>训练配置 · 即时生效</h4>
            {cfgRows(cfg)}
          </>
        }
      />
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

// Numeric cfg keys only — StepRow steppers take numbers; booleans (blkGuide/blkDim) and 'mode' are excluded
type NumKey = { [K in keyof Cfg]: Cfg[K] extends number ? K : never }[keyof Cfg]

// Blackout line capacity: stage width = min(80vw, 42em) (vc-zone 10vw x2 padding + blkpage max-width); computed directly since the config phase has no DOM
function blkCpl(c: Cfg): number {
  return Math.floor(Math.min((0.8 * window.innerWidth) / c.fontBlk, 42))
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
    <TrainerResult
      heading="阅读完成"
      big={rec.wpm}
      cap={`${unit}/分钟`}
      facts={
        <>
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
        </>
      }
      rating={
        <>
          <div className="star-label">还记得多少？</div>
          <div className="star-sub">
            为刚读内容的回忆质量打分，只记给你自己看
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <StarRating
              value={rating ?? 0}
              onValue={(n) => {
                setRating(n)
                void rateSession(rec.id, n)
              }}
            />
          </div>
          <span className="sr-only" role="status">
            {rating != null ? `已评 ${rating} 星` : ''}
          </span>
        </>
      }
      quiz={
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
            <Button
              variant="primary-sm"
              onClick={() => {
                setComp(null)
                setQuizOpen(true)
              }}
            >
              {comp != null ? '再测一次' : '做理解测验'}
            </Button>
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
      }
      onAgain={onAgain}
      onSwap={onSwap}
    />
  )
}
