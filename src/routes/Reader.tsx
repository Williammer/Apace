import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  bookTitle,
  db,
  recordSession,
  saveProgress,
  setSessionComp,
  type Book,
  type SessionRec,
} from '../db/schema'
import { unitLen } from '../lib/units'
import { bankTimed } from '../lib/timed'
import { fmtTime } from '../lib/modes'
import { coachLine, wpmOf } from '../lib/analysis'
import { loadCfg } from '../lib/cfg'
import { loadTheme, resolvedMode } from '../lib/theme'
import { CJK_PUNCT, CJK_STOP, LAT_STOP } from '../lib/quiz'
import { chapterAt, keepJump, tocTargetIndex } from '../lib/toc'
import { pageStepIndex } from '../lib/paging'
import {
  bookWpm,
  defaultRange,
  defaultWpm,
  paraCum,
  type Range,
} from '../lib/range'
import {
  Button,
  Drawer,
  Quiz,
  RangePicker,
  Reader as ReaderShell,
  Toc,
  useScrollLit,
  useStopwatch,
  type RangeChapter,
  type ReaderCfg,
} from '@apace/ds'
import { AppRail, AppTopBar } from '../chrome'

// Reading layout (line-height / font size / page width): persisted in localStorage, one shared copy site-wide
// w 612 = 36em at fs 17: the measure audit's band (34–38em ≈ 66–75 latin-char
// equivalents) — 720px was 42em, past the Bringhurst upper bound
type ReadCfg = ReaderCfg
const DEF_CFG: ReadCfg = { lh: 2.1, fs: 17, w: 612 }
function clampRead(v: unknown, lo: number, hi: number, fb: number): number {
  return typeof v === 'number' && Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, v))
    : fb
}
function loadReadCfg(): ReadCfg {
  try {
    const raw = JSON.parse(
      localStorage.getItem('sr:readcfg') || '{}',
    ) as Partial<ReadCfg>
    return {
      lh: clampRead(raw.lh, 1.6, 2.8, DEF_CFG.lh),
      fs: clampRead(raw.fs, 14, 24, DEF_CFG.fs),
      w: clampRead(raw.w, 560, 960, DEF_CFG.w),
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

// Desktop zoom (html zoom: var(--z)) makes scrollY/innerHeight visual while offsetTop
// stays layout-space — divide the visual midline back before comparing paragraphs
function zoomFactor(): number {
  return parseFloat(getComputedStyle(document.documentElement).zoom) || 1
}

// Rich imports: image blobs -> object URLs for the DS block list, created on book entry
// and revoked on leave/switch (unresolved assets render as alt text until they land)
function useBookAssets(book: Book | undefined): Record<string, string> {
  const [assets, setAssets] = useState<Record<string, string>>({})
  useEffect(() => {
    setAssets({})
    if (!book?.blocks?.some((b) => b.type === 'img' && b.asset)) return
    let dead = false
    const urls: string[] = []
    void db.book_assets
      .where('book_id')
      .equals(book.id)
      .toArray()
      .then((list) => {
        if (dead) return
        const m: Record<string, string> = {}
        for (const a of list) {
          const u = URL.createObjectURL(a.data)
          urls.push(u)
          m[a.id] = u
        }
        setAssets(m)
      })
    return () => {
      dead = true
      for (const u of urls) URL.revokeObjectURL(u)
    }
  }, [book?.id, book?.blocks])
  return assets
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

  // Tab title carries the book while reading for easy tab identification; restored on leave
  useEffect(() => {
    if (!book) return
    const prev = document.title
    document.title = `${bookTitle(book.title)} · Apace 十行`
    return () => {
      document.title = prev
    }
  }, [book])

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

  const assets = useBookAssets(book)

  const artRef = useRef<HTMLElement>(null)
  const paraRef = useRef(0) // paragraph at the viewport midline (range anchor)
  const lit = useScrollLit(artRef)
  // Pause-aware timing window (DS useStopwatch): ms() is the live read for the scroll
  // closure and settlement, running/started drive the UI
  const sw = useStopwatch(1000)
  const offRef = useRef(0) // current reading character offset (paragraph start crossing the viewport midline)
  const offStartRef = useRef(0) // offRef snapshot when timing began: the quiz scope anchors here
  // Timed-window accounting: only movement while the clock runs is reading — per-event
  // forward deltas telescope into timedRef (backward movement is not debited, TOC
  // jumps and page steps set navRef and are never credited)
  const lastOffRef = useRef(0)
  // Highest offset already credited in this timing window (anti re-bill; see bankTimed)
  const hiOffRef = useRef(0)
  const timedRef = useRef(0)
  const navRef = useRef(false)
  const saveTRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [panelIdx, setPanelIdx] = useState<number | null>(null)
  // Settled session: rec is null when nothing new was covered (no record minted);
  // wpm/units/ms carry the display values either way
  const [result, setResult] = useState<{
    rec: SessionRec | null
    wpm: number
    units: number
    ms: number
    comp: number | null
  } | null>(null)
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizOff, setQuizOff] = useState(0) // offRef snapshot at quiz-open (refs are not readable during render)
  const [quizFrom, setQuizFrom] = useState(0) // matching timer-start snapshot: the quiz covers only this session's delta
  const [cfg, setCfgState] = useState<ReadCfg>(loadReadCfg)
  const [curToc, setCurToc] = useState(0)
  const pendingJumpRef = useRef<{ chapter: number; until: number } | null>(null)
  // in-flight TOC jump: keeps the clicked chapter highlighted while a clamped scroll can't reach the midline
  const toc = useMemo(() => book?.toc ?? [], [book])

  // Training-range popover: paragraph anchors + estimates shared with the trainer.
  // cum keys on the text string so live-query re-emits never re-scan the book
  const [rangeOpen, setRangeOpen] = useState(false)
  const [rangeSel, setRangeSel] = useState<Range | null>(null)
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], [])
  const bookText = book?.text
  const cum = useMemo(
    () => (bookText ? paraCum(bookText).cum : [0]),
    [bookText],
  )
  const chapters: RangeChapter[] | undefined =
    toc.length >= 2 ? toc.map((e) => ({ label: e.t, para: e.para })) : undefined
  const wpm = book
    ? (bookWpm(sessions ?? [], book.id) ?? defaultWpm(book.cjk))
    : 500
  // units per viewport page at the CURRENT reading layout (fs/lh/w live in cfg)
  const unitsPerPage = Math.max(
    1,
    Math.round(
      (cfg.w / cfg.fs) *
        (innerHeight / (cfg.fs * cfg.lh)) *
        (book?.cjk ? 1 : 0.25),
    ),
  )

  function toggleRange() {
    setRangeOpen((o) => {
      if (!o)
        setRangeSel(
          rangeSel ?? defaultRange(cum, chapters, paraRef.current, wpm),
        )
      return !o
    })
  }

  function trainRange(r: Range) {
    setRangeOpen(false)
    void navigate({
      to: '/train',
      search: { book: book!.id, from: r.from, to: r.to },
    })
  }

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

  // Reset transient per-book UI/timing state whenever the active book changes
  const bookId = book?.id
  const stopStopwatch = useEffectEvent(() => sw.stop())
  useEffect(() => {
    stopStopwatch()
    setPanelIdx(null)
    setRangeOpen(false)
    setRangeSel(null)
    setResult(null)
    setQuizOpen(false)
    setCurToc(0)
    paraRef.current = 0
    offRef.current = 0
    lastOffRef.current = 0
    hiOffRef.current = 0
    timedRef.current = 0
    pendingJumpRef.current = null
  }, [bookId])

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
        scrollToPara(target)
      })
  }, [book, paras])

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
      const mid = (scrollY + innerHeight * 0.4) / zoomFactor()
      let idx = 0
      for (let i = 0; i < art.children.length; i++) {
        const el = art.children[i] as HTMLElement
        // rich lists interleave figures: every child carries its paragraph anchor
        if (el.offsetTop < mid) idx = Number(el.dataset.para ?? i)
      }
      offRef.current = starts[Math.min(idx, starts.length - 1)] ?? 0
      paraRef.current = idx // paragraph the reader sits on: the range popover's anchor
      if (sw.isRunning() && !navRef.current) {
        // forward-only credit against the window's high-water mark: scrolling
        // back and forward again must not re-bill the crossed range
        const b = bankTimed(
          book.text,
          lastOffRef.current,
          hiOffRef.current,
          offRef.current,
        )
        timedRef.current += b.timed
        hiOffRef.current = b.hi
      }
      navRef.current = false
      lastOffRef.current = offRef.current
      if (toc.length >= 2) {
        const midline = chapterAt(toc, idx)
        const c = keepJump(midline, pendingJumpRef.current, performance.now())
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
    if (!books) return
    if (!books.length) {
      void navigate({ to: '/library' })
      return
    }
    if (bookParam && !book) {
      void navigate({ to: '/read', replace: true })
    }
  }, [books, bookParam, book, navigate])

  // Land the result card clear of the sticky tools bar (plain scroll-to-bottom tucks
  // the card top under .rd-top — same offset math as scrollToPara, runs after commit)
  useEffect(() => {
    if (!result) return
    const el = document.querySelector('.rd-result')
    if (!el) return
    const head =
      document.querySelector('.rd-top')?.getBoundingClientRect().height ?? 0
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - head - 12,
      behavior: 'smooth',
    })
  }, [result])

  // No book param (or stale/deleted book param): pick a book first (the top-bar reading tab lands here)
  const progresses = useLiveQuery(() => db.progress.toArray(), [], [])
  if (books && books.length > 0 && !book) {
    return (
      <div className="vc-root rail-on rd">
        <AppRail lit={0} />
        <AppTopBar path="/read" />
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
                  <span className="t">{bookTitle(b.title)}</span>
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
    if (!sw.started) {
      setResult(null)
      setQuizOpen(false)
      offStartRef.current = offRef.current
      timedRef.current = 0
      lastOffRef.current = offRef.current
      hiOffRef.current = offRef.current // fresh window: no credited range yet
      sw.start()
      return
    }
    if (sw.running) sw.pause()
    else sw.resume()
  }

  async function settle() {
    if (!sw.started || !book) return
    const ms = sw.ms()
    sw.stop()
    // Timed-window delta: movement credited only while the clock ran (reading while
    // paused, TOC jumps and page steps never count), backward movement not debited
    const units = timedRef.current
    const wpm = wpmOf(units, ms)
    if (units > 0) {
      const th = loadTheme()
      const rec = await recordSession(book, 'read', wpm, units, ms, {
        fam: th.fam,
        mode: resolvedMode(th),
      })
      setResult({ rec, wpm, units, ms, comp: null })
    } else {
      setResult({ rec: null, wpm, units, ms, comp: null })
    }
    setQuizOpen(false)
  }

  function quizDone(pct: number) {
    if (!result?.rec) return
    void setSessionComp(result.rec.id, pct)
    setResult({ ...result, comp: pct })
  }

  // Companion panel: jump from the current paragraph straight into training (the reading position becomes the training start)
  function trainFromPara(i: number) {
    if (!book) return
    void saveProgress(
      book.id,
      unitLen(book.text.slice(0, starts[i] ?? 0)),
      unitLen(book.text),
      loadCfg().mode, // the mode the trainer will actually run, not a hardcoded one
    )
    localStorage.setItem('sr:last', book.id)
    void navigate({ to: '/train', search: { book: book.id, cont: true } })
  }

  // Position a block element at the top of the reading area, clear of the sticky .rd-top bar
  // (scrollIntoView would tuck it under the bar — 263px tall when the tools wrap on mobile)
  function scrollToEl(el: HTMLElement | null) {
    if (!el) return
    const place = () => {
      const head =
        document.querySelector('.rd-top')?.getBoundingClientRect().height ?? 0
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - head - 12,
        behavior: 'auto',
      })
    }
    place()
    // Kai woff2 chunks load async — when they swap in, the text reflows and the position drifts; re-anchor once
    if (document.fonts.status !== 'loaded')
      void document.fonts.ready.then(place)
  }

  // Paragraph index -> element: every rendered block carries data-para (text blocks
  // their own rank, figures the preceding paragraph); first DOM match is the text block itself
  function scrollToPara(i: number) {
    scrollToEl(
      artRef.current?.querySelector(`[data-para="${i}"]`) as HTMLElement | null,
    )
  }

  // TOC jump: toc stores paragraph indexes (aligned to the Reader's paragraph space at import), direct positioning.
  // PDF bookmarks anchor at PAGE starts — the heading can sit a few paragraphs in; snap forward onto it when it matches.
  // Short documents physically clamp before the target reaches the midline, so the
  // chapter highlight must come from the click (optimistic) until the midline catches up.
  function jumpToc(entryIdx: number) {
    const e = toc[entryIdx]
    if (!e) return
    const target = tocTargetIndex(paras, e.para, e.t)
    navRef.current = true // a chapter jump is navigation: the crossed distance is not reading
    setCurToc(entryIdx)
    pendingJumpRef.current = {
      chapter: entryIdx,
      until: performance.now() + 800,
    }
    scrollToPara(target)
  }

  const sel = panelIdx != null ? paras[panelIdx] : null

  // Page stepping (DS Reader ‹ ›): one reading viewport per click — viewport height minus
  // the sticky bar, zoom-compensated into layout px; forward anchors the first paragraph
  // below the fold (never skips text), backward anchors one page up (lib/paging has the tests)
  function step(dir: 1 | -1) {
    const art = artRef.current
    if (!art) return
    const z = zoomFactor()
    const head =
      document.querySelector('.rd-top')?.getBoundingClientRect().height ?? 0
    const pageH = (innerHeight - head) / z // one reading page in layout px
    const readingTop = (scrollY + head) / z // reading-area top edge in layout px
    const tops: number[] = []
    let anchor = 0
    for (let i = 0; i < art.children.length; i++) {
      const t = (art.children[i] as HTMLElement).offsetTop
      tops.push(t)
      if (t <= readingTop) anchor = i // last paragraph starting at/above the reading top
    }
    // pageStepIndex works in child-index space (figures included); scroll to that element
    navRef.current = true // page stepping is navigation: the crossed distance is not reading
    scrollToEl(
      art.children[
        pageStepIndex(tops, anchor, pageH, dir, readingTop)
      ] as HTMLElement,
    )
  }

  return (
    <div className={`vc-root rail-on rd${toc.length >= 2 ? ' has-toc' : ''}`}>
      <AppRail lit={lit} />

      <ReaderShell
        topBar={<AppTopBar path="/read" />}
        title={bookTitle(book.title)}
        meta={`${book.text.length.toLocaleString()} 字符 · ${paras.length} 段`}
        paragraphs={paras}
        blocks={book.blocks}
        resolveAsset={(id) => assets[id]}
        cfg={cfg}
        onCfg={setCfg}
        timing={{
          elapsedSec: sw.elapsedMs / 1000,
          // shell contract: running = a timing window exists; paused is a sub-state
          running: sw.started,
          paused: sw.started && !sw.running,
        }}
        onToggleTimer={toggleTimer}
        onSettle={() => void settle()}
        onStep={step}
        current={panelIdx != null && sel != null ? panelIdx : -1}
        onParagraphClick={setPanelIdx}
        articleRef={artRef}
        tools={
          <span className="rd-cfgwrap">
            <Button variant="quiet" active={rangeOpen} onClick={toggleRange}>
              范围
            </Button>
            {rangeOpen && rangeSel && (
              <div
                className="rd-cfg rp-pop"
                role="dialog"
                aria-label="训练范围"
              >
                <h4>训练范围</h4>
                <RangePicker
                  chapters={chapters}
                  cum={cum}
                  currentPara={paraRef.current}
                  wpm={wpm}
                  unitsPerPage={unitsPerPage}
                  value={rangeSel}
                  onValue={setRangeSel}
                />
                <Button
                  variant="primary-sm"
                  onClick={() => trainRange(rangeSel)}
                >
                  用此范围训练
                </Button>
              </div>
            )}
          </span>
        }
      />

      {toc.length >= 2 && (
        <Toc
          items={toc.map((e, i) => ({ key: String(i), label: e.t }))}
          current={String(curToc)}
          onJump={(k) => jumpToc(Number(k))}
        />
      )}

      {result && (
        <div className="vc-card rd-result" aria-live="polite">
          <h2>本次日常阅读</h2>
          <div className="facts">
            <div>
              <b className="mono">{result.wpm}</b>
              <span>{unit}/分钟</span>
            </div>
            <div>
              <b className="mono">{result.units.toLocaleString()}</b>
              <span>{unit}数</span>
            </div>
            <div>
              <b className="mono">{fmtTime(result.ms)}</b>
              <span>用时</span>
            </div>
            {result.comp != null && (
              <div>
                <b className="mono">{result.comp}%</b>
                <span>理解率</span>
              </div>
            )}
          </div>
          {result.units > 0 ? (
            <p className="coach">
              {coachLine(result.wpm, result.comp, book.cjk)}
            </p>
          ) : (
            <p className="coach">
              计时期间没有推进到新的阅读位置，本次未生成记录。
            </p>
          )}
          {!quizOpen && result.comp == null && result.rec != null && (
            <Button
              variant="primary-sm"
              onClick={() => {
                setQuizFrom(offStartRef.current)
                setQuizOff(offRef.current)
                setQuizOpen(true)
              }}
            >
              做一次理解测验
            </Button>
          )}
          {quizOpen && (
            <Quiz
              // order-independent: scrolling above the session start before opening must not blank the scope
              text={book.text.slice(
                Math.min(quizFrom, quizOff),
                Math.max(quizFrom, quizOff),
              )}
              cjk={book.cjk}
              onScore={quizDone}
            />
          )}
        </div>
      )}

      <Drawer
        open={panelIdx != null && sel != null}
        onClose={() => setPanelIdx(null)}
        title="伴读"
      >
        {panelIdx != null && sel != null && (
          <>
            <p className="pts mono">
              第 {panelIdx + 1}/{paras.length} 段 · {sel.length} 字 · 已读{' '}
              {Math.round(((panelIdx + 1) / paras.length) * 100)}%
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
            <Button
              variant="primary-sm"
              onClick={() => trainFromPara(panelIdx)}
            >
              用本段做闪视训练
            </Button>
          </>
        )}
      </Drawer>
    </div>
  )
}
