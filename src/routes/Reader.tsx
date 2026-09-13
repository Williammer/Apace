import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  db,
  recordSession,
  saveProgress,
  setSessionComp,
  type Book,
  type SessionRec,
} from '../db/schema'
import { unitLen } from '../lib/units'
import { fmtTime } from '../lib/modes'
import { coachLine } from '../lib/analysis'
import { loadTheme, resolvedMode } from '../lib/theme'
import { CJK_PUNCT, CJK_STOP, LAT_STOP } from '../lib/quiz'
import { TopBar } from '../components/TopBar'
import { Rail } from '../components/Rail'
import { useScrollLit } from '../components/useScrollLit'
import { Quiz } from '../components/Quiz'

// Reading layout (line-height / font size / page width): persisted in localStorage, one shared copy site-wide
interface ReadCfg {
  lh: number
  fs: number
  w: number
}
const DEF_CFG: ReadCfg = { lh: 2.1, fs: 17, w: 720 }
function loadReadCfg(): ReadCfg {
  try {
    return {
      ...DEF_CFG,
      ...JSON.parse(localStorage.getItem('sr:readcfg') || '{}'),
    }
  } catch {
    return { ...DEF_CFG }
  }
}

// Paragraph keywords (local statistics): content words present in the paragraph but rare across the book, ranked by info = length x rarity
function keywords(para: string, book: string): string[] {
  const freq = (s: string) => book.split(s).length - 1
  const cands =
    book.length && /[⺀-鿿぀-ヿ]/.test(para)
      ? [...new Set(para.match(/[⺀-鿿豈-﫿぀-ヿ가-힯]{2,6}/g) || [])].filter(
          (w) => !CJK_STOP.test(w) && !CJK_PUNCT.test(w),
        )
      : [
          ...new Set(
            (para.match(/[A-Za-z][A-Za-z'-]{3,}/g) || []).map((w) =>
              w.toLowerCase(),
            ),
          ),
        ].filter((w) => !LAT_STOP.has(w))
  return cands
    .map((w) => ({
      w,
      s: w.length * Math.log(1 + book.length / Math.max(1, freq(w) * w.length)),
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.w)
}

// Daily reading (v2-01 s-reader): serif body + tap-paragraph companion panel + timed settlement + post-reading quiz
export function Reader() {
  const navigate = useNavigate()
  const { book: bookParam } = useSearch({ from: '/read' })
  const books = useLiveQuery(
    () => db.books.orderBy('created_at').reverse().toArray(),
    [],
    undefined,
  )
  const book: Book | undefined = books?.find((b) => b.id === bookParam)

  const paras = useMemo(
    () =>
      book
        ? book.text
            .split(/\n+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    [book],
  )
  // Start character offset of each paragraph (progress / settlement / jump-to-training all anchor on it)
  const starts = useMemo(() => {
    const out = [0]
    for (const p of paras) out.push(out[out.length - 1] + p.length + 1)
    return out
  }, [paras])

  const artRef = useRef<HTMLElement>(null)
  const lit = useScrollLit(artRef)
  const t0Ref = useRef(0)
  const offRef = useRef(0) // current reading character offset (paragraph start crossing the viewport midline)
  const saveTRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [panelIdx, setPanelIdx] = useState<number | null>(null)
  const [timing, setTiming] = useState(false)
  const [paused, setPaused] = useState(false)
  const accRef = useRef(0) // net elapsed ms booked so far (accrued on pause, survives repeated pause/resume)
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<{
    rec: SessionRec
    comp: number | null
  } | null>(null)
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizOff, setQuizOff] = useState(0) // offRef snapshot at quiz-open (refs are not readable during render)
  const [cfg, setCfgState] = useState<ReadCfg>(loadReadCfg)
  const [cfgOpen, setCfgOpen] = useState(false)
  const [curToc, setCurToc] = useState(0)
  const toc = useMemo(() => book?.toc ?? [], [book])

  // Persist after render: the state updater stays pure (React may double-invoke or discard updaters)
  useEffect(() => {
    try {
      localStorage.setItem('sr:readcfg', JSON.stringify(cfg))
    } catch {
      /* non-critical data */
    }
  }, [cfg])

  function setCfg(patch: Partial<ReadCfg>) {
    setCfgState((c) => ({ ...c, ...patch }))
  }

  // Return to the last-read paragraph (read progress); runs once on the book's first layout
  const restoredRef = useRef('')
  useEffect(() => {
    if (!book || !artRef.current || restoredRef.current === book.id) return
    restoredRef.current = book.id
    void db.progress
      .where('book_id')
      .equals(book.id)
      .first()
      .then((p) => {
        if (!p || p.mode !== 'read' || !p.unit_offset) return
        let acc = 0,
          target = 0
        for (let i = 0; i < paras.length; i++) {
          acc += unitLen(paras[i])
          if (acc >= p.unit_offset) {
            target = i
            break
          }
          target = i
        }
        artRef.current?.children[target]?.scrollIntoView({ block: 'start' })
      })
  }, [book, paras])

  // While timing: refresh the readout every second (pause freezes the clock, never resets)
  useEffect(() => {
    if (!timing || paused) return
    const t = setInterval(
      () =>
        setElapsed((accRef.current + performance.now() - t0Ref.current) / 1000),
      1000,
    )
    return () => clearInterval(t)
  }, [timing, paused])

  // Scroll -> current paragraph offset + current chapter; debounced progress save; one safety save on unmount
  useEffect(() => {
    if (!book) return
    const save = () => {
      if (!offRef.current) return
      void saveProgress(
        book.id,
        unitLen(book.text.slice(0, offRef.current)),
        unitLen(book.text),
        'read',
      )
    }
    const onScroll = () => {
      const art = artRef.current
      if (!art) return
      const mid = scrollY + innerHeight * 0.4
      let idx = 0
      for (let i = 0; i < art.children.length; i++) {
        const el = art.children[i] as HTMLElement
        if (el.offsetTop < mid) idx = i
      }
      offRef.current = starts[Math.min(idx, starts.length - 1)] ?? 0
      if (toc.length >= 2) {
        let c = 0
        for (let i = 0; i < toc.length; i++) if (toc[i].para <= idx) c = i
        setCurToc((prev) => (prev === c ? prev : c))
      }
      if (saveTRef.current) clearTimeout(saveTRef.current)
      saveTRef.current = setTimeout(save, 800)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('scroll', onScroll)
      if (saveTRef.current) clearTimeout(saveTRef.current)
      save()
    }
  }, [book, starts, toc])

  useEffect(() => {
    if (books && !books.length) void navigate({ to: '/library' })
  }, [books, navigate])

  // No book param: pick a book first (the top-bar reading tab lands here)
  const progresses = useLiveQuery(() => db.progress.toArray(), [], [])
  if (books && !bookParam) {
    return (
      <div className="vc-root rail-on rd">
        <Rail lit={0} />
        <TopBar />
        <section className="vc-sect">
          <div className="sect-h">
            <h3>选一本书 · 开始阅读</h3>
          </div>
          <div className="mats">
            {books.map((b) => {
              const p = progresses.find((x) => x.book_id === b.id)
              const pct =
                p && p.total_units
                  ? Math.min(
                      100,
                      Math.round((p.unit_offset / p.total_units) * 100),
                    )
                  : null
              return (
                <button
                  type="button"
                  key={b.id}
                  onClick={() =>
                    void navigate({ to: '/read', search: { book: b.id } })
                  }
                >
                  <span className="t">{b.title}</span>
                  <span className="m mono">
                    {b.text.length.toLocaleString()} 字符
                    {pct != null
                      ? ` · ${pct}%`
                      : b.label
                        ? ` · ${b.label}`
                        : ''}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="note">
            衬线正文自在读 · 可计时、可测验 · 更多书从书库导入
          </p>
        </section>
      </div>
    )
  }

  if (!book) return null

  const unit = book.cjk ? '字' : '词'

  // Timing button has three states: idle -> start; timing -> pause; paused -> resume (finish goes through settlement)
  function toggleTimer() {
    if (!timing) {
      accRef.current = 0
      setElapsed(0)
      setResult(null)
      setQuizOpen(false)
      t0Ref.current = performance.now()
      setTiming(true)
      setPaused(false)
      return
    }
    if (paused) {
      t0Ref.current = performance.now()
      setPaused(false)
    } else {
      accRef.current += performance.now() - t0Ref.current
      setElapsed(accRef.current / 1000)
      setPaused(true)
    }
  }

  async function settle() {
    if (!timing || !book) return
    const ms = accRef.current + (paused ? 0 : performance.now() - t0Ref.current)
    setTiming(false)
    setPaused(false)
    const readText = book.text.slice(
      0,
      Math.max(offRef.current, starts[1] ?? 0),
    )
    const units = Math.max(1, unitLen(readText))
    const mins = Math.max(ms / 60000, 1 / 60)
    const th = loadTheme()
    const rec = await recordSession(
      book,
      'read',
      Math.round(units / mins),
      units,
      ms,
      { fam: th.fam, mode: resolvedMode(th) },
    )
    setResult({ rec, comp: null })
    setQuizOpen(false)
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    })
  }

  function quizDone(pct: number) {
    if (!result) return
    void setSessionComp(result.rec.id, pct)
    setResult({ ...result, comp: pct })
  }

  // Companion panel: jump from the current paragraph straight into flash training (the reading position becomes the training start)
  function trainFromPara(i: number) {
    if (!book) return
    void saveProgress(
      book.id,
      unitLen(book.text.slice(0, starts[i] ?? 0)),
      unitLen(book.text),
      'rsvp',
    )
    localStorage.setItem('sr:last', book.id)
    void navigate({ to: '/train', search: { book: book.id, cont: true } })
  }

  // TOC jump: toc stores paragraph indexes (aligned to the Reader's paragraph space at import), direct positioning
  function jumpToc(para: number) {
    artRef.current?.children[para]?.scrollIntoView({ block: 'start' })
  }

  const sel = panelIdx != null ? paras[panelIdx] : null
  const CFG_ROWS = [
    { label: '行高', key: 'lh' as const, min: 1.6, max: 2.8, step: 0.1 },
    { label: '字号', key: 'fs' as const, min: 14, max: 24, step: 1 },
    { label: '页宽', key: 'w' as const, min: 560, max: 960, step: 40 },
  ]

  return (
    <div className={`vc-root rail-on rd${toc.length >= 2 ? ' has-toc' : ''}`}>
      <Rail lit={lit} />

      <div className="rd-top">
        <TopBar />
        <div className="rtools">
          <span className="t">{book.title}</span>
          <span className="by mono">
            {book.text.length.toLocaleString()} 字符 · {paras.length} 段
          </span>
          <span className="sp" />
          {timing && (
            <span className="mono tmr" aria-live="off">
              {fmtTime(elapsed * 1000)}
            </span>
          )}
          <button
            type="button"
            className={`tgl${timing && !paused ? ' on' : ''}`}
            aria-pressed={timing}
            onClick={toggleTimer}
          >
            {timing ? (paused ? '已暂停 · 继续' : '计时中') : '计时阅读'}
          </button>
          {timing && (
            <button
              type="button"
              className="tgl settle"
              onClick={() => void settle()}
            >
              读完结算
            </button>
          )}
          <span className="rd-cfgwrap">
            <button
              type="button"
              className={`tgl${cfgOpen ? ' on' : ''}`}
              aria-expanded={cfgOpen}
              onClick={() => setCfgOpen((o) => !o)}
            >
              Aa
            </button>
            {cfgOpen && (
              <div className="rd-cfg" role="group" aria-label="版面设置">
                <h4>版面</h4>
                {CFG_ROWS.map((r) => (
                  <div className="row" key={r.key}>
                    <span>{r.label}</span>
                    <span className="ctr">
                      <button
                        type="button"
                        aria-label={`减小${r.label}`}
                        onClick={() =>
                          setCfg({
                            [r.key]: Math.max(
                              r.min,
                              +(cfg[r.key] - r.step).toFixed(1),
                            ),
                          } as Partial<ReadCfg>)
                        }
                      >
                        −
                      </button>
                      <b className="mono">
                        {r.key === 'lh' ? cfg.lh.toFixed(1) : `${cfg[r.key]}px`}
                      </b>
                      <button
                        type="button"
                        aria-label={`增大${r.label}`}
                        onClick={() =>
                          setCfg({
                            [r.key]: Math.min(
                              r.max,
                              +(cfg[r.key] + r.step).toFixed(1),
                            ),
                          } as Partial<ReadCfg>)
                        }
                      >
                        +
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </span>
        </div>
      </div>

      {toc.length >= 2 && (
        <nav className="rd-toc" aria-label="目录">
          {toc.map((e, i) => (
            <button
              type="button"
              key={`${e.para}-${e.t}`}
              className={i === curToc ? 'on' : ''}
              onClick={() => jumpToc(e.para)}
            >
              {e.t}
            </button>
          ))}
        </nav>
      )}

      {result && (
        <div className="vc-card rd-result" aria-live="polite">
          <h2>本次日常阅读</h2>
          <div className="facts">
            <div>
              <b className="mono">{result.rec.wpm}</b>
              <span>{unit}/分钟</span>
            </div>
            <div>
              <b className="mono">{result.rec.units.toLocaleString()}</b>
              <span>{unit}数</span>
            </div>
            <div>
              <b className="mono">{fmtTime(result.rec.duration_ms)}</b>
              <span>用时</span>
            </div>
            {result.comp != null && (
              <div>
                <b className="mono">{result.comp}%</b>
                <span>理解率</span>
              </div>
            )}
          </div>
          <p className="coach">
            {coachLine(result.rec.wpm, result.comp, book.cjk)}
          </p>
          {!quizOpen && result.comp == null && (
            <button
              type="button"
              className="vc-go-sm"
              onClick={() => {
                setQuizOff(offRef.current)
                setQuizOpen(true)
              }}
            >
              做一次理解测验
            </button>
          )}
          {quizOpen && (
            <Quiz
              text={book.text.slice(0, Math.max(quizOff, starts[1] ?? 0))}
              cjk={book.cjk}
              onScore={quizDone}
            />
          )}
        </div>
      )}

      <article
        className="rplist"
        ref={artRef}
        style={{
          fontSize: cfg.fs,
          lineHeight: cfg.lh,
          width: `min(94vw, ${cfg.w}px)`,
        }}
      >
        {paras.map((p, i) => (
          <p
            key={starts[i]}
            role="button"
            className={`rp${panelIdx === i ? ' sel' : ''}`}
            tabIndex={0}
            onClick={() => setPanelIdx(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setPanelIdx(i)
              }
            }}
          >
            {p}
          </p>
        ))}
      </article>
      <p className="note">点任意段落看伴读要点 · 无压力模式不评分</p>

      {sel != null && panelIdx != null && (
        <aside className="rpanel" aria-label="伴读面板">
          <div className="ph">
            <b>伴读</b>
            <button type="button" onClick={() => setPanelIdx(null)}>
              关闭
            </button>
          </div>
          <p className="pts mono">
            第 {panelIdx + 1}/{paras.length} 段 · {paras[panelIdx].length} 字 ·
            已读 {Math.round(((panelIdx + 1) / paras.length) * 100)}%
          </p>
          {keywords(sel, book.text).length > 0 && (
            <div className="wl">
              <h4>关键词</h4>
              <div className="kws">
                {keywords(sel, book.text).map((w) => (
                  <span key={w} className="kw">
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="demo-tag">要点为本地统计 · 正式版由 AI 实时生成</p>
          <button
            type="button"
            className="vc-go-sm"
            onClick={() => trainFromPara(panelIdx)}
          >
            用本段做闪视训练
          </button>
        </aside>
      )}
    </div>
  )
}
