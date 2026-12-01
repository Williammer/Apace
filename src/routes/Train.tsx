import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react'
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
import { unitLen } from '../lib/units'
import {
  MODES,
  STATE_LABEL,
  fmtTime,
  unitWord,
  TRAIN_MODES,
} from '../lib/modes'
import { wpmOf } from '../lib/analysis'
import { loadTheme, resolvedMode } from '../lib/theme'
import { idxForOffset, session } from '../lib/session'
import {
  bookWpm,
  defaultRange,
  defaultWpm,
  paraCum,
  rangeParas,
  type Range,
} from '../lib/range'
import { renderStage, updateGuide } from '../stage/render'
import {
  Button,
  CheckRow,
  ModeCard,
  ModeCardGroup,
  Quiz,
  RangePicker,
  StarRating,
  StepRow,
  TrainerConfig,
  TrainerResult,
  TrainerStage,
  type RangeChapter,
} from '@apace/ds'
import { setSessionComp } from '../db/schema'

export function Train() {
  const navigate = useNavigate()
  const {
    book: bookParam,
    from: fromParam,
    to: toParam,
  } = useSearch({
    from: '/train',
  })
  const [cfg, setCfgState] = useState<Cfg>(() => loadCfg())
  // cfgRef mirrors cfg state; setCfg is the only writer and updates it synchronously, so ticks/reconfig see config changes immediately
  const cfgRef = useRef(cfg)
  const [phase, setPhase] = useState<'config' | 'train' | 'done'>('config')
  const [doneRec, setDoneRec] = useState<SessionRec | null>(null)
  const [quizText, setQuizText] = useState('') // text this run covered (from the start anchor), set at finish
  const startOffRef = useRef(0) // unit offset where this run began: the quiz anchor
  const [paused, setPaused] = useState(false)
  const [playPop, setPlayPop] = useState(0)
  const [tcfgOpen, setTcfgOpen] = useState(false)
  // Training scope (paragraph anchors): null until the book's paragraph space is
  // ready; rangeRef carries the start's full-book unit offset so progress saves
  // map range-relative positions back into book coordinates
  const [rangeSel, setRangeSel] = useState<Range | null>(null)
  const rangeRef = useRef<{
    from: number
    to: number
    startUnits: number
  } | null>(null)
  const trainBookRef = useRef<{
    id: string
    title: string
    text: string
    cjk: boolean
  } | null>(null)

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
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], [])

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

  // Paragraph space + estimates for the range picker. cum keys on the TEXT string
  // (stable identity), not the book record — live-query re-emits must not re-scan
  // the whole book for units
  const bookText = book?.text
  const cum = useMemo(
    () => (bookText ? paraCum(bookText).cum : [0]),
    [bookText],
  )
  const chapters: RangeChapter[] | undefined =
    book?.toc && book.toc.length >= 2
      ? book.toc.map((e) => ({ label: e.t, para: e.para }))
      : undefined
  // saved progress as a paragraph index (the「当前阅读处」start)
  const contPara = useMemo(() => {
    if (!savedProgress?.unit_offset || cum.length < 2) return undefined
    let i = 0
    for (let k = 1; k < cum.length - 1; k++)
      if (cum[k]! <= savedProgress.unit_offset) i = k
    return i
  }, [savedProgress, cum])
  // Estimate basis: this book's measured median, else the script-aware constant
  const wpm = book
    ? (bookWpm(sessions ?? [], book.id) ?? defaultWpm(book.cjk))
    : 500
  // units per reading viewport at the default layout (page counts are 约 anyway)
  const unitsPerPage = Math.max(
    1,
    Math.round((612 / 17) * (window.innerHeight / (17 * 2.1))),
  )

  // Reset book-scoped range selection when navigating between books in-place
  const bookId = book?.id
  useEffect(() => {
    setRangeSel(null)
  }, [bookId])

  // Initial range: anchors sent by the calling surface (the Reader's popover), or
  // the smart default — start where the reader is, end at the chapter end (else
  // ~10 estimated minutes of material)
  useEffect(() => {
    if (!book || rangeSel || cum.length < 2) return
    const last = cum.length - 2
    if (
      fromParam != null &&
      toParam != null &&
      fromParam < toParam &&
      toParam <= last
    )
      setRangeSel({ from: fromParam, to: toParam })
    else setRangeSel(defaultRange(cum, chapters, contPara, wpm))
  }, [book, cum, chapters, contPara, wpm, fromParam, toParam, rangeSel])

  function setCfg(patch: Partial<Cfg>) {
    const next = { ...cfgRef.current, ...patch }
    cfgRef.current = next
    setCfgState(next)
    saveCfg(next)
    // Config change mid-training (pause panel): rebuild steps anchored at the unit offset, effective immediately; blackout line capacity recomputed for the new font size
    if (phase === 'train' && session.book) session.reconfig(next, blkCpl(next))
  }

  // Range runs live in pseudo-book coordinates; map positions back to the book's
  // unit space for progress saves (the range start is invisible to the session)
  const bookOffset = () =>
    (rangeRef.current?.startUnits ?? 0) + session.unitOffset()

  function start() {
    if (!book) return
    const last = cum.length - 2
    const r =
      rangeSel && rangeSel.from < rangeSel.to ? rangeSel : { from: 0, to: last }
    const full = r.from === 0 && r.to >= last
    // A bounded range trains on a sliced pseudo-book; the session stays offset-
    // agnostic and quiz/progress stay range-scoped (positions map back above)
    const text = full ? book.text : rangeParas(book.text, r).join('\n\n')
    const tb = { id: book.id, title: book.title, text, cjk: book.cjk }
    trainBookRef.current = tb
    session.prepare(tb, cfgRef.current, blkCpl(cfgRef.current))
    rangeRef.current = full
      ? null
      : { from: r.from, to: r.to, startUnits: cum[r.from] ?? 0 }
    startOffRef.current = 0 // the pseudo-book already starts at the range anchor
    session.begin()
    setPhase('train')
  }

  // Stable identities: the keydown listener stays registered once per phase instead of per tick render, and the closure stays fresh for the current book
  const exitTrain = useCallback(() => {
    if ((session.state === 'running' || session.state === 'paused') && book) {
      session.pause()
      void saveProgress(book.id, bookOffset(), unitLen(book.text), session.mode)
    }
    setTcfgOpen(false)
    setPhase('config') // back to the config page (home is only for switching books); progress saved, resume-from-last-position available
  }, [book, setPhase, setTcfgOpen])

  const onToggle = useCallback(() => {
    session.toggle()
    if (session.state === 'running') setTcfgOpen(false) // resuming collapses the config panel
    if (session.state === 'paused' && book) {
      void saveProgress(book.id, bookOffset(), unitLen(book.text), session.mode)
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
      row('每行间隔（秒）', 'secPerLineBlk', 0.1, 10, 0.1, MODES.blackout.hint)
      row('正文字号', 'fontBlk', 10, 58, 1)
      check(
        '逐词高亮引导',
        'blkGuide',
        '当前段的词在整个停留时间（每行间隔 × 该段行数）内匀速点亮，与段落推进同一时钟；暂停时冻结。',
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
    let last = session.state
    const un = session.subscribe(() => {
      const st = session.state
      const prev = last
      last = st
      if (prev === 'paused' && st === 'running') setPlayPop((n) => n + 1) // resume signal: one ▶ pop-and-fade
      setPaused(st === 'paused') // same-value React renders are skipped; the tick hot path costs nothing
      // Record only on the transition into done: saving flips the book label, which
      // re-emits books and re-runs this effect — a fresh subscription must not read
      // state 'done' as a second finish (the double-record race)
      if (st === 'done' && prev !== 'done') {
        const b = book
        // Quiz scope: what this run actually covered, from the start anchor to the end
        // (steps repack under mid-run reconfig, the unit offset stays the invariant)
        setQuizText(
          session.steps
            .slice(idxForOffset(session.prefix, startOffRef.current))
            .map((x) => x.s)
            .join('\n'),
        )
        void (async () => {
          const units = session.consumed // units actually read (ticks + blackout manual advance), never the whole book
          // Light/dark is a first-class dimension: read the current choice on finish (direct loadTheme call avoids a stale value in the subscribe closure)
          const th = loadTheme()
          if (units > 0) {
            const rec = await recordSession(
              b,
              session.mode,
              wpmOf(units, session.elapsed),
              units,
              session.elapsed,
              { fam: th.fam, mode: resolvedMode(th) },
            )
            // at range end: the pseudo-book total maps onto the book's offset
            await saveProgress(
              b.id,
              (rangeRef.current?.startUnits ?? 0) + session.totalUnits(),
              unitLen(b.text),
              session.mode,
            )
            setDoneRec(rec)
          } else {
            // Fast-forwarded through without reading: the position moves on, but there is no measurement to keep
            await saveProgress(
              b.id,
              (rangeRef.current?.startUnits ?? 0) + session.totalUnits(),
              unitLen(b.text),
              session.mode,
            )
            setDoneRec(null)
          }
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
    // Word-by-word guide (blackout): the highlight moves between ticks — incremental
    // class flips only, never a stage rebuild (rebuilding every 100ms destroyed DOM
    // nodes under the cursor and ate clicks). rAF-paced so the guide tracks the
    // paragraph flip within a frame instead of up to a 100ms poll beat behind it;
    // tabs hiding stall rAF, which is fine — visibilitychange auto-pauses anyway
    let raf = 0
    const guide = () => {
      const c = cfgRef.current
      if (
        c.mode === 'blackout' &&
        c.blkGuide &&
        session.state === 'running' &&
        stageRef.current
      )
        updateGuide(stageRef.current, session, c)
      raf = requestAnimationFrame(guide)
    }
    raf = requestAnimationFrame(guide)
    return () => {
      un()
      cancelAnimationFrame(raf)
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
        {rangeSel && (
          <div className="vc-range">
            <h4 className="vc-h">训练范围</h4>
            <RangePicker
              chapters={chapters}
              cum={cum}
              currentPara={contPara}
              wpm={wpm}
              unitsPerPage={unitsPerPage}
              value={rangeSel}
              onValue={setRangeSel}
            />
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
  // Range context for the facts row: whole book, or the covered slice in percent
  const totalUnits = cum[cum.length - 1] || 1
  const rangeFact = rangeRef.current
    ? `${Math.round(((cum[rangeRef.current.from] ?? 0) / totalUnits) * 100)}–${Math.round(((cum[rangeRef.current.to + 1] ?? totalUnits) / totalUnits) * 100)}%`
    : '全文'
  return (
    <Result
      key={doneRec?.id ?? 'none'}
      rec={doneRec}
      book={book}
      unit={unitWord(book)}
      quizText={quizText}
      rangeFact={rangeFact}
      onAgain={() => {
        startOffRef.current = 0
        // a restart re-runs the same material (range included), not the whole book
        session.restart(trainBookRef.current ?? book, cfgRef.current)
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
  quizText,
  rangeFact,
  onAgain,
  onSwap,
}: {
  rec: SessionRec | null
  book: Book
  unit: string
  quizText: string
  rangeFact: string
  onAgain: () => void
  onSwap: () => void
}) {
  const [rating, setRating] = useState<number | null>(rec?.rating ?? null)
  const [quizOpen, setQuizOpen] = useState(false)
  const [comp, setComp] = useState<number | null>(rec?.comp ?? null)
  // Nothing actually read (fast-forwarded through): position saved, no record minted
  if (!rec)
    return (
      <TrainerResult
        heading="阅读完成"
        big="—"
        cap="未记录"
        facts={<span>本次只跳读、没有实际阅读的内容，未生成测定记录</span>}
        onAgain={onAgain}
        onSwap={onSwap}
      />
    )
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
            <b>{rangeFact}</b>范围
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
              text={quizText}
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
