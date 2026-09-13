import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, recordSession, saveProgress, setSessionComp, type Book, type SessionRec } from '../db/schema'
import { unitLen } from '../lib/units'
import { fmtTime } from '../lib/modes'
import { coachLine } from '../lib/analysis'
import { loadTheme, resolvedMode } from '../lib/theme'
import { CJK_PUNCT, CJK_STOP, LAT_STOP } from '../lib/quiz'
import { TopBar } from '../components/TopBar'
import { Rail, useScrollLit } from '../components/Rail'
import { Quiz } from '../components/Quiz'

// 版面配置（行高/字号/页宽）：localStorage 持久，全站阅读共用一份
interface ReadCfg { lh: number; fs: number; w: number }
const DEF_CFG: ReadCfg = { lh: 2.1, fs: 17, w: 720 }
function loadReadCfg(): ReadCfg {
  try { return { ...DEF_CFG, ...JSON.parse(localStorage.getItem('sr:readcfg') || '{}') } } catch { return { ...DEF_CFG } }
}

// 段落关键词（本地统计）：段内出现、全书中稀有的实词，按 信息量=长度×稀有度 排序
function keywords(para: string, book: string): string[] {
  const freq = (s: string) => book.split(s).length - 1
  const cands = book.length && /[⺀-鿿぀-ヿ]/.test(para)
    ? [...new Set(para.match(/[⺀-鿿豈-﫿぀-ヿ가-힯]{2,6}/g) || [])].filter(w => !CJK_STOP.test(w) && !CJK_PUNCT.test(w))
    : [...new Set((para.match(/[A-Za-z][A-Za-z'-]{3,}/g) || []).map(w => w.toLowerCase()))].filter(w => !LAT_STOP.has(w))
  return cands
    .map(w => ({ w, s: w.length * Math.log(1 + book.length / Math.max(1, freq(w) * w.length)) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map(x => x.w)
}

// 日常阅读（v2-01 s-reader）：衬线正文 + 点段伴读 + 计时结算 + 读后测验
export function Reader() {
  const navigate = useNavigate()
  const { book: bookParam } = useSearch({ from: '/read' })
  const books = useLiveQuery(() => db.books.orderBy('created_at').reverse().toArray(), [], undefined)
  const book: Book | undefined = books?.find(b => b.id === bookParam)

  const paras = useMemo(() => (book ? book.text.split(/\n+/).map(s => s.trim()).filter(Boolean) : []), [book])
  // 每段起始字符偏移（进度/结算/跳训练都以它为准）
  const starts = useMemo(() => {
    const out = [0]
    for (const p of paras) out.push(out[out.length - 1] + p.length + 1)
    return out
  }, [paras])

  const artRef = useRef<HTMLElement>(null)
  const lit = useScrollLit(artRef)
  const t0Ref = useRef(0)
  const offRef = useRef(0)          // 当前阅读到的字符偏移（视口中线经过的段落起点）
  const saveTRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [panelIdx, setPanelIdx] = useState<number | null>(null)
  const [timing, setTiming] = useState(false)
  const [paused, setPaused] = useState(false)
  const accRef = useRef(0)          // 已入账的净计时毫秒（暂停时把当前段累计进来，跨多次暂停/继续）
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<{ rec: SessionRec; comp: number | null } | null>(null)
  const [quizOpen, setQuizOpen] = useState(false)
  const [cfg, setCfgState] = useState<ReadCfg>(loadReadCfg)
  const [cfgOpen, setCfgOpen] = useState(false)
  const [curToc, setCurToc] = useState(0)
  const toc = book?.toc ?? []

  function setCfg(patch: Partial<ReadCfg>) {
    setCfgState(c => {
      const n = { ...c, ...patch }
      try { localStorage.setItem('sr:readcfg', JSON.stringify(n)) } catch { /* 非关键数据 */ }
      return n
    })
  }

  // 回到上次读到的段落（read 进度）；只在本书首次布局时执行
  const restoredRef = useRef('')
  useEffect(() => {
    if (!book || !artRef.current || restoredRef.current === book.id) return
    restoredRef.current = book.id
    void db.progress.where('book_id').equals(book.id).first().then(p => {
      if (!p || p.mode !== 'read' || !p.unit_offset) return
      let acc = 0, target = 0
      for (let i = 0; i < paras.length; i++) {
        acc += unitLen(paras[i])
        if (acc >= p.unit_offset) { target = i; break }
        target = i
      }
      artRef.current?.children[target]?.scrollIntoView({ block: 'start' })
    })
  }, [book, paras])

  // 计时中：每秒刷新读数（暂停时停表冻结，不清零）
  useEffect(() => {
    if (!timing || paused) return
    const t = setInterval(() => setElapsed((accRef.current + performance.now() - t0Ref.current) / 1000), 1000)
    return () => clearInterval(t)
  }, [timing, paused])

  // 滚动 → 当前段落偏移 + 当前章节；防抖存进度；卸载兜底存一次
  useEffect(() => {
    if (!book) return
    const save = () => {
      if (!offRef.current) return
      void saveProgress(book.id, unitLen(book.text.slice(0, offRef.current)), unitLen(book.text), 'read')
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
        setCurToc(prev => prev === c ? prev : c)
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

  // 无 book 参数：先选书（顶栏「阅读」入口落到这里）
  const progresses = useLiveQuery(() => db.progress.toArray(), [], [])
  if (books && !bookParam) {
    return (
      <div className="vc-root rail-on rd">
        <Rail lit={0} />
        <TopBar />
        <section className="vc-sect">
          <div className="sect-h"><h3>选一本书 · 开始阅读</h3></div>
          <div className="mats">
            {books.map(b => {
              const p = progresses.find(x => x.book_id === b.id)
              const pct = p && p.total_units ? Math.min(100, Math.round((p.unit_offset / p.total_units) * 100)) : null
              return (
                <button type="button" key={b.id} onClick={() => void navigate({ to: '/read', search: { book: b.id } })}>
                  <span className="t">{b.title}</span>
                  <span className="m mono">
                    {b.text.length.toLocaleString()} 字符{pct != null ? ` · ${pct}%` : b.label ? ` · ${b.label}` : ''}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="note">衬线正文自在读 · 可计时、可测验 · 更多书从书库导入</p>
        </section>
      </div>
    )
  }

  if (!book) return null

  const unit = book.cjk ? '字' : '词'

  // 计时按钮三态：未开始→开始；计时中→暂停；已暂停→继续（结束走「读完结算」）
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
    const readText = book.text.slice(0, Math.max(offRef.current, starts[1] ?? 0))
    const units = Math.max(1, unitLen(readText))
    const mins = Math.max(ms / 60000, 1 / 60)
    const th = loadTheme()
    const rec = await recordSession(book, 'read', Math.round(units / mins), units, ms, { fam: th.fam, mode: resolvedMode(th) })
    setResult({ rec, comp: null })
    setQuizOpen(false)
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
  }

  function quizDone(pct: number) {
    if (!result) return
    void setSessionComp(result.rec.id, pct)
    setResult({ ...result, comp: pct })
  }

  // 伴读面板：从当前段直接进闪视训练（把阅读位置写成训练起点）
  function trainFromPara(i: number) {
    if (!book) return
    void saveProgress(book.id, unitLen(book.text.slice(0, starts[i] ?? 0)), unitLen(book.text), 'rsvp')
    localStorage.setItem('sr:last', book.id)
    void navigate({ to: '/train', search: { book: book.id, cont: true } })
  }

  // 目录跳转：toc 存段落序号（导入时已对齐 Reader 的段落空间），直接定位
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
          <span className="by mono">{book.text.length.toLocaleString()} 字符 · {paras.length} 段</span>
          <span className="sp" />
          {timing && <span className="mono tmr" aria-live="off">{fmtTime(elapsed * 1000)}</span>}
          <button type="button" className={`tgl${timing && !paused ? ' on' : ''}`} aria-pressed={timing} onClick={toggleTimer}>
            {timing ? (paused ? '已暂停 · 继续' : '计时中') : '计时阅读'}
          </button>
          {timing && <button type="button" className="tgl settle" onClick={() => void settle()}>读完结算</button>}
          <span className="rd-cfgwrap">
            <button type="button" className={`tgl${cfgOpen ? ' on' : ''}`} aria-expanded={cfgOpen} onClick={() => setCfgOpen(o => !o)}>Aa</button>
            {cfgOpen && (
              <div className="rd-cfg" role="group" aria-label="版面设置">
                <h4>版面</h4>
                {CFG_ROWS.map(r => (
                  <div className="row" key={r.key}>
                    <span>{r.label}</span>
                    <span className="ctr">
                      <button type="button" aria-label={`减小${r.label}`} onClick={() => setCfg({ [r.key]: Math.max(r.min, +(cfg[r.key] - r.step).toFixed(1)) } as Partial<ReadCfg>)}>−</button>
                      <b className="mono">{r.key === 'lh' ? cfg.lh.toFixed(1) : `${cfg[r.key]}px`}</b>
                      <button type="button" aria-label={`增大${r.label}`} onClick={() => setCfg({ [r.key]: Math.min(r.max, +(cfg[r.key] + r.step).toFixed(1)) } as Partial<ReadCfg>)}>+</button>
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
            <button type="button" key={i} className={i === curToc ? 'on' : ''} onClick={() => jumpToc(e.para)}>{e.t}</button>
          ))}
        </nav>
      )}

      {result && (
        <div className="vc-card rd-result" aria-live="polite">
          <h2>本次日常阅读</h2>
          <div className="facts">
            <div><b className="mono">{result.rec.wpm}</b><span>{unit}/分钟</span></div>
            <div><b className="mono">{result.rec.units.toLocaleString()}</b><span>{unit}数</span></div>
            <div><b className="mono">{fmtTime(result.rec.duration_ms)}</b><span>用时</span></div>
            {result.comp != null && <div><b className="mono">{result.comp}%</b><span>理解率</span></div>}
          </div>
          <p className="coach">{coachLine(result.rec.wpm, result.comp, book.cjk)}</p>
          {!quizOpen && result.comp == null && (
            <button type="button" className="vc-go-sm" onClick={() => setQuizOpen(true)}>做一次理解测验</button>
          )}
          {quizOpen && <Quiz text={book.text.slice(0, Math.max(offRef.current, starts[1] ?? 0))} cjk={book.cjk} onScore={quizDone} />}
        </div>
      )}

      <article className="rplist" ref={artRef} style={{ fontSize: cfg.fs, lineHeight: cfg.lh, width: `min(94vw, ${cfg.w}px)` }}>
        {paras.map((p, i) => (
          <p
            key={i} className={`rp${panelIdx === i ? ' sel' : ''}`} tabIndex={0}
            onClick={() => setPanelIdx(i)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPanelIdx(i) } }}
          >{p}</p>
        ))}
      </article>
      <p className="note">点任意段落看伴读要点 · 无压力模式不评分</p>

      {sel != null && panelIdx != null && (
        <div className="rpanel" role="complementary" aria-label="伴读面板">
          <div className="ph">
            <b>伴读</b>
            <button type="button" onClick={() => setPanelIdx(null)}>关闭</button>
          </div>
          <p className="pts mono">第 {panelIdx + 1}/{paras.length} 段 · {paras[panelIdx].length} 字 · 已读 {Math.round(((panelIdx + 1) / paras.length) * 100)}%</p>
          {keywords(sel, book.text).length > 0 && (
            <div className="wl">
              <h4>关键词</h4>
              <div className="kws">{keywords(sel, book.text).map(w => <span key={w} className="kw">{w}</span>)}</div>
            </div>
          )}
          <p className="demo-tag">要点为本地统计 · 正式版由 AI 实时生成</p>
          <button type="button" className="vc-go-sm" onClick={() => trainFromPara(panelIdx)}>用本段做闪视训练</button>
        </div>
      )}
    </div>
  )
}
