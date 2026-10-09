// Three throwaway design-system directions on the existing /?variant=A|B|C route.
// Question: light reading workspace, open-book study, or focus-first instrument?
// Prototype render helpers deliberately keep their state in one place and have no
// test scaffolding. Complexity exemptions below are limited to this throwaway file.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Button,
  CheckRow,
  Dialog,
  Popover,
  PrototypeSwitcher,
  Select,
  Slider,
  Tooltip,
} from '@apace/ds'
import type { Book, SessionRec } from '../db/schema'
import { graphemes } from '../lib/graphemes'
import { unitLen } from '../lib/units'
import markLight from '../../assets/brand/apace-mark-light.svg'
import markDark from '../../assets/brand/apace-mark-dark.svg'
import { VariantA, VariantB, VariantC } from './DesignSystemLayouts.prototype'

const VARIANTS = [
  { key: 'A', name: '轻阅' },
  { key: 'B', name: '书页' },
  { key: 'C', name: '视野' },
]
type Variant = 'A' | 'B' | 'C'
type View = 'read' | 'train' | 'library'
type PreviewBook = Pick<Book, 'id' | 'title' | 'text' | 'cjk'>
function speedUnit(book: PreviewBook | undefined) {
  if (!book) return '单位/分'
  return book.cjk ? '字/分' : '词/分'
}
const DIRECTIONS = {
  A: {
    theme: 'lab',
    font: 'hei',
    mode: 'light',
    name: '轻阅',
    subtitle: '留白之间，让注意力回到文字。',
    detail: '轻薄边界 / 浮起的控件 / 侧栏工作台',
  },
  B: {
    theme: 'warm',
    font: 'song',
    mode: 'light',
    name: '书页',
    subtitle: '打开一页，也打开一段自己的时间。',
    detail: '对开书页 / 压印边框 / 纸张层次',
  },
  C: {
    theme: 'obs',
    font: 'hei',
    mode: 'dark',
    name: '视野',
    subtitle: '让视线有节奏，让理解有余地。',
    detail: '专注舞台 / 嵌入式控件 / 夜间仪表',
  },
} as const

const SAMPLES: PreviewBook[] = [
  {
    id: 'prototype-attention',
    title: '注意力的形状',
    cjk: true,
    text: '阅读不是把每一个字装进口袋，而是在文字之间建立联系。一段话读完，留下的未必是原句，却可能是一个新的问题，或者一种看待事物的角度。\n\n清晨的书桌上，光线刚好越过杯沿。合上消息窗口，把手机翻过来，让眼前只剩下这一页。专注不一定从努力开始，有时候，它从少一点干扰开始。\n\n我们的视线并不是匀速滑过文字的。它停顿、跳跃，偶尔回到上一行。那些短暂的停留，让散落的字词成为有意义的句子。阅读的节奏，就藏在这些不被察觉的间隙里。\n\n速度是一个刻度，不是阅读的终点。遇到熟悉的内容，可以轻快地走过；遇到改变想法的句子，不妨多停一会儿。真正适合自己的节奏，容得下快，也容得下慢。\n\n试着读完一小段，再把视线从屏幕上移开。用自己的话说说刚才读到了什么。能够复述的部分，往往比计时器上的数字，更接近理解的样子。\n\n一页接着一页，我们练习的不只是看得更快。我们也练习判断：哪些值得停留，哪些可以略过，哪些值得在空白处，留下一个问号。',
  },
  {
    id: 'prototype-slow',
    title: '慢下来，读进去',
    cjk: true,
    text: '雨落在窗外，房间里的声音反而清楚起来。翻书的轻响，杯底碰到桌面的声音，还有读到一句话时，不自觉停下来的呼吸。\n\n选择一个不必赶路的段落，读完之后，给它起一个自己的标题。不要急着翻下一页。看看这个标题，是否真的说出了段落里最重要的事情。\n\n阅读有时像散步。同一条路，在不同的日子里，会让人看见不同的风景。重读不是后退，而是带着新的问题，再走一次。',
  },
  {
    id: 'prototype-practice',
    title: 'The practice of reading',
    cjk: false,
    text: 'A quiet page offers something rare: a chance to follow one thought all the way to its end. Reading begins when we give that thought enough room.\n\nSpeed is useful when it serves understanding. Slow down for a difficult claim. Move freely through familiar examples. A good reading pace is a choice, not a fixed number.\n\nClose the page for a moment. Describe the idea in your own words. The places where you hesitate are not failures; they are invitations to look again.',
  },
]

function Icon({
  name,
}: {
  name: 'book' | 'sun' | 'moon' | 'play' | 'lines' | 'check'
}) {
  const paths = {
    book: 'M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3V4Zm9 2v15',
    sun: 'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z',
    play: 'm9 5 11 7-11 7V5Z',
    lines: 'M4 6h16M4 12h12M4 18h16',
    check: 'm5 12 4 4L19 6',
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}

// fallow-ignore-next-line complexity
export default function DesignPrototype({
  variant,
  books,
  sessions,
}: {
  variant: Variant
  books: Book[]
  sessions: SessionRec[]
}) {
  const navigate = useNavigate()
  const direction = DIRECTIONS[variant]
  const available: PreviewBook[] = books.length ? books : SAMPLES
  const [selected, setSelected] = useState<string>()
  const book = available.find((b) => b.id === selected) ?? available[0]
  const [view, setView] = useState<View>('read')
  const [paragraph, setParagraph] = useState(0)
  const [size, setSize] = useState(18)
  const [lineHeight, setLineHeight] = useState(2)
  const [width, setWidth] = useState(640)
  const [speed, setSpeed] = useState(360)
  const [guided, setGuided] = useState(true)
  const [mode, setMode] = useState<'light' | 'dark' | null>(null)
  const [font, setFont] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(0)
  const [note, setNote] = useState('')
  const [savedNotes, setSavedNotes] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const viewportRef = useRef<HTMLDivElement>(null)
  const resolvedMode = mode ?? direction.mode
  const paras = useMemo(
    () =>
      book.text
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
    [book.text],
  )
  const currentParagraph = Math.min(paragraph, Math.max(0, paras.length - 1))
  const chunks = useMemo(() => {
    const text = paras[currentParagraph] ?? ''
    const units = book.cjk ? graphemes(text) : text.split(/\s+/).filter(Boolean)
    const n = book.cjk ? 9 : 5
    return Array.from({ length: Math.ceil(units.length / n) }, (_, i) =>
      units.slice(i * n, (i + 1) * n).join(book.cjk ? '' : ' '),
    )
  }, [book.cjk, paras, currentParagraph])
  const currentStep = Math.min(step, Math.max(0, chunks.length - 1))
  const excerpt = chunks[currentStep] ?? '本书暂无可预览的文字'

  useLayoutEffect(() => {
    viewportRef.current?.scrollTo(0, 0)
  }, [view, book.id, currentParagraph])

  useLayoutEffect(() => {
    const html = document.documentElement
    const attrs = {
      'data-thm': direction.theme,
      'data-font': font ?? direction.font,
      'data-mode': resolvedMode,
      'data-prototype': variant,
    }
    const previous = Object.keys(attrs).map(
      (key) => [key, html.getAttribute(key)] as const,
    )
    for (const [key, value] of Object.entries(attrs))
      html.setAttribute(key, value)
    return () => {
      for (const [key, value] of previous) {
        if (value === null) html.removeAttribute(key)
        else html.setAttribute(key, value)
      }
    }
  }, [direction, variant, resolvedMode, font])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(
      () => {
        if (currentStep + 1 >= chunks.length) {
          setPlaying(false)
          setNotice('这一段已读完。放慢一点，试着回想它的意思。')
        } else setStep(currentStep + 1)
      },
      Math.max(200, (60000 * unitLen(excerpt)) / speed),
    )
    return () => window.clearTimeout(timer)
  }, [playing, currentStep, chunks.length, excerpt, book.cjk, speed])

  useEffect(() => {
    const pause = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', pause)
    return () => document.removeEventListener('visibilitychange', pause)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  function selectBook(id: string) {
    setSelected(id)
    setParagraph(0)
    setStep(0)
    setPlaying(false)
    setView('read')
  }
  function changeView(next: View) {
    setPlaying(false)
    setView(next)
  }
  function changeVariant(key: string) {
    if (key !== 'A' && key !== 'B' && key !== 'C') return
    setPlaying(false)
    setMode(null)
    setFont(null)
    void navigate({
      to: '/',
      search: (old) => ({ ...old, variant: key }),
      replace: true,
      resetScroll: false,
    })
  }
  function nextParagraph(index: number) {
    setParagraph(index)
    setStep(0)
    setPlaying(false)
  }

  const navigation = (
    <nav className="prototype-nav" aria-label="原型工作区">
      {(
        [
          { key: 'read', label: '阅读屋' },
          { key: 'train', label: '训练台' },
          { key: 'library', label: '书籍库' },
        ] as const
      ).map((tab) => (
        <button
          key={tab.key}
          aria-current={view === tab.key ? 'page' : undefined}
          onClick={() => changeView(tab.key)}
        >
          {tab.label}
          {tab.key === 'library' && <small>{available.length}</small>}
        </button>
      ))}
    </nav>
  )

  const settings = (
    <div className="prototype-settings">
      <h3>让文字适合你</h3>
      <p>仅预览，不改变你的阅读偏好。</p>
      <label>
        字号 <output>{size} px</output>
        <Slider
          ariaLabel="阅读字号"
          min={15}
          max={24}
          value={size}
          onValue={setSize}
        />
      </label>
      <label>
        行距 <output>{lineHeight.toFixed(1)}</output>
        <Slider
          ariaLabel="阅读行距"
          min={1.6}
          max={2.6}
          step={0.1}
          value={lineHeight}
          onValue={setLineHeight}
        />
      </label>
      <label>
        版心 <output>{width} px</output>
        <Slider
          ariaLabel="阅读版心"
          min={480}
          max={720}
          step={20}
          value={width}
          onValue={setWidth}
        />
      </label>
      <div className="prototype-setting-row">
        <span>字体</span>
        <Select
          ariaLabel="阅读字体"
          value={font ?? direction.font}
          onValue={setFont}
          options={[
            { value: 'hei', label: '黑体' },
            { value: 'song', label: '宋体' },
            { value: 'kai', label: '楷体' },
            { value: 'inter', label: 'Inter' },
          ]}
        />
      </div>
      <CheckRow label="标记当前段落" checked={guided} onCheck={setGuided} />
      <Button
        variant="link"
        onClick={() => {
          setSize(18)
          setLineHeight(2)
          setWidth(640)
          setFont(null)
          setGuided(true)
        }}
      >
        恢复默认排版
      </Button>
    </div>
  )

  const masthead = (
    <header className="prototype-masthead">
      <a
        href="/"
        className="prototype-brand"
        onClick={(e) => {
          e.preventDefault()
          void navigate({ to: '/', search: {} })
        }}
      >
        <img src={resolvedMode === 'dark' ? markDark : markLight} alt="" />
        <span>
          Apace<span className="prototype-brand-cn">十行</span>
        </span>
      </a>
      <span className="prototype-masthead-caption">{direction.subtitle}</span>
      <div className="prototype-masthead-actions">
        <Tooltip label="原型只读取书籍，不改写书库、阅读进度或训练记录。">
          <span className="prototype-local">
            <i />
            {books.length ? '本机书库 · 只读预览' : '示例书库 · 不保存'}
          </span>
        </Tooltip>
        <Button
          aria-label={resolvedMode === 'dark' ? '切换为浅色' : '切换为深色'}
          onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
        >
          <Icon name={resolvedMode === 'dark' ? 'sun' : 'moon'} />
          {resolvedMode === 'dark' ? '浅色' : '深色'}
        </Button>
      </div>
    </header>
  )

  // fallow-ignore-next-line complexity
  function renderContext() {
    return (
      <div className="prototype-context">
        <div className="prototype-context-title">
          <Icon name="book" />
          <span>{view === 'library' ? '我的阅读空间' : '正在阅读'}</span>
        </div>
        <h2>{book.title}</h2>
        <span className="prototype-book-meta">
          {books.length ? '本机书籍' : 'Apace 原创示例'}
          <span>{paras.length} 段</span>
        </span>
        <div className="prototype-context-rule" />
        <div className="prototype-context-title">
          <span>阅读位置</span>
          <span className="mono">
            {paras.length ? currentParagraph + 1 : 0} / {paras.length}
          </span>
        </div>
        <div className="prototype-chapters">
          {paras.slice(0, 8).map((p, index) => (
            <button
              key={index}
              aria-current={currentParagraph === index ? 'location' : undefined}
              onClick={() => {
                nextParagraph(index)
                changeView('read')
              }}
            >
              <span className="mono">{String(index + 1).padStart(2, '0')}</span>
              <span>
                {p.slice(0, 15)}
                {p.length > 15 ? '…' : ''}
              </span>
            </button>
          ))}
        </div>
        {paras.length > 8 && (
          <span className="prototype-muted">
            目录仅预览前 8 段，正文可逐段浏览。
          </span>
        )}
        <div className="prototype-context-rule" />
        <div className="prototype-context-title">换一本读</div>
        <Select
          ariaLabel="选择预览书籍"
          value={book.id}
          onValue={selectBook}
          options={available.map((b) => ({ value: b.id, label: b.title }))}
        />
      </div>
    )
  }

  function renderTools() {
    return (
      <div className="prototype-tools">
        <div className="prototype-segments" aria-label="阅读方式">
          <button
            aria-pressed={view === 'read'}
            onClick={() => changeView('read')}
          >
            <Icon name="lines" />
            自由阅读
          </button>
          <button
            aria-pressed={view === 'train'}
            onClick={() => changeView('train')}
          >
            <Icon name="play" />
            节奏训练
          </button>
        </div>
        <div className="prototype-tools-actions">
          <Popover trigger="Aa 排版">{settings}</Popover>
          <Dialog
            trigger={
              <>笔记{savedNotes.length > 0 && ` ${savedNotes.length}`}</>
            }
            title="留一点自己的想法"
            description="原型笔记只保留在内存，刷新后清空，不写入书库。"
          >
            <div className="prototype-note">
              <label htmlFor="prototype-note">读到了什么？</label>
              <textarea
                id="prototype-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="用自己的话，留下一句话。"
                rows={4}
              />
              <Button
                disabled={!note.trim()}
                onClick={() => {
                  setSavedNotes((old) => [...old, note.trim()])
                  setNote('')
                  setNotice('笔记已暂存，仅保留在本次原型中。')
                }}
              >
                暂存笔记
              </Button>
              <ul>
                {savedNotes.map((text, index) => (
                  <li key={index}>{text}</li>
                ))}
              </ul>
            </div>
          </Dialog>
        </div>
      </div>
    )
  }

  // fallow-ignore-next-line complexity
  function renderReading() {
    return (
      <div
        className="prototype-reading"
        style={
          {
            '--prototype-reading-size': `${size}px`,
            '--prototype-reading-leading': lineHeight,
            '--prototype-reading-width': `${width}px`,
          } as CSSProperties
        }
      >
        <div className="prototype-reading-heading">
          <span>{books.length ? '从你的书库继续' : '关于阅读的一点思考'}</span>
          <span className="mono">{book.cjk ? '中文' : 'English'}</span>
        </div>
        <h1>{book.title}</h1>
        <p className="prototype-reading-deck">
          {books.length
            ? '让文字先行，让工具退后。'
            : '在更快之前，先找到自己的节奏。'}
        </p>
        <div className="prototype-reading-byline">
          <span>{books.length ? '本地文本预览' : 'Apace 阅读札记'}</span>
          <span>{paras.length} 段文字</span>
          <span>自由阅读</span>
        </div>
        <article className="prototype-prose" aria-label={book.title}>
          {paras
            .slice(currentParagraph, currentParagraph + 3)
            .map((text, index) => (
              <p
                key={`${book.id}-${currentParagraph + index}`}
                data-current={guided && index === 0 ? '' : undefined}
              >
                {text}
              </p>
            ))}
          {paras.length === 0 && (
            <p>本书暂无可预览的文字，请从侧栏选择另一本书。</p>
          )}
        </article>
        <div className="prototype-reading-bottom">
          <span className="prototype-page-mark">
            读至第{' '}
            <b className="mono">{paras.length ? currentParagraph + 1 : 0}</b> 段
          </span>
          <div>
            <Button
              disabled={currentParagraph === 0}
              onClick={() => nextParagraph(currentParagraph - 1)}
            >
              上一段
            </Button>
            <Button
              disabled={currentParagraph + 1 >= paras.length}
              onClick={() => nextParagraph(currentParagraph + 1)}
            >
              下一段
            </Button>
          </div>
        </div>
        <aside className="prototype-reading-tip">
          <span className="prototype-tip-mark">读</span>
          <div>
            <strong>不必把每一页，都读成一场比赛。</strong>
            <p>读完这一段，试着用自己的话，回想一个留下来的想法。</p>
          </div>
          <button onClick={() => changeView('train')}>
            试试节奏训练 <span aria-hidden="true">↗</span>
          </button>
        </aside>
      </div>
    )
  }

  // fallow-ignore-next-line complexity
  function renderTraining() {
    return (
      <section className="prototype-training">
        <div className="prototype-section-heading">
          <div>
            <span className="prototype-muted">为理解，留一点余地</span>
            <h1>找到阅读的节奏</h1>
          </div>
          <span className="prototype-status">
            <i />
            {playing ? '正在预览' : '准备就绪'}
          </span>
        </div>
        <div className="prototype-stage">
          <div className="prototype-stage-meta">
            <span>{book.title}</span>
            <span className="mono">
              {chunks.length ? currentStep + 1 : 0} / {chunks.length}
            </span>
          </div>
          <div className="prototype-stage-content">
            <span>{excerpt}</span>
          </div>
          <div className="prototype-stage-baseline" />
          <span className="prototype-stage-hint">行组闪视 · 当前段落预览</span>
          <progress
            value={chunks.length ? currentStep + 1 : 0}
            max={Math.max(1, chunks.length)}
            aria-label="训练段落进度"
          />
        </div>
        <div className="prototype-training-controls">
          <div>
            <span>目标速度</span>
            <b className="mono">
              {speed}
              <small>{book.cjk ? '字/分' : '词/分'}</small>
            </b>
            <Slider
              ariaLabel="训练速度"
              min={120}
              max={720}
              step={30}
              value={speed}
              onValue={setSpeed}
            />
          </div>
          <Button
            variant="primary-sm"
            disabled={!chunks.length}
            onClick={() => {
              if (!playing && currentStep === chunks.length - 1) setStep(0)
              setPlaying(!playing)
            }}
          >
            {playing ? '暂停预览' : '开始预览'}
          </Button>
          <Button
            onClick={() => {
              setPlaying(false)
              setStep(0)
            }}
          >
            重置
          </Button>
        </div>
        <p className="prototype-muted">
          只预览节奏，不计时入库。速度不是成绩，理解才是目的。
        </p>
        <details className="prototype-details">
          <summary>为什么从舒适的速度开始？</summary>
          <p>
            更快不一定意味着理解更多。先选择可以跟上的速度，读完后回想内容，再逐步调整。这里的速度由你控制，不是个性化测定结果。
          </p>
        </details>
      </section>
    )
  }

  // fallow-ignore-next-line complexity
  function renderLibrary() {
    const filteredBooks = available.filter((b) =>
      b.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
    )
    return (
      <section className="prototype-library">
        <div className="prototype-section-heading">
          <div>
            <span className="prototype-muted">下一段时间，交给哪一本？</span>
            <h1>我的书籍库</h1>
          </div>
          <span className="prototype-count mono">{available.length} 本</span>
        </div>
        <label className="prototype-search">
          <Icon name="lines" />
          <input
            aria-label="搜索书籍"
            placeholder="按书名查找…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="清空搜索" onClick={() => setQuery('')}>
              ×
            </button>
          )}
        </label>
        <div className="prototype-books">
          {filteredBooks.map((b, index) => (
            <button
              key={b.id}
              className="prototype-book"
              onClick={() => selectBook(b.id)}
            >
              <div className="prototype-cover" data-cover={index % 3}>
                <Icon name="book" />
                <strong>{b.title}</strong>
                <span>Apace 阅读藏书</span>
              </div>
              <span className="prototype-book-row">
                <strong>{b.title}</strong>
                <span aria-hidden="true">↗</span>
              </span>
              <span className="prototype-muted">
                {b.id === book.id ? '正在阅读' : '打开阅读'} ·{' '}
                {b.cjk ? '中文' : 'English'}
              </span>
            </button>
          ))}
        </div>
        {filteredBooks.length === 0 && (
          <p className="prototype-empty">
            没有找到“{query}”。换一个关键词试试。
          </p>
        )}
        <div className="prototype-library-foot">
          <Icon name="check" />
          <span>
            {books.length
              ? '正在只读展示你的本机书库。导入和删除请退出原型后操作。'
              : '这里是原创示例内容，不会导入到你的正式书库。'}
          </span>
        </div>
        <details className="prototype-details">
          <summary>
            本机训练记录 <span className="mono">{sessions.length}</span>
          </summary>
          {sessions.length ? (
            <table className="prototype-records">
              <thead>
                <tr>
                  <th>日期</th>
                  <th>书籍</th>
                  <th>速度</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 4).map((s) => {
                  const b = books.find((item) => item.id === s.book_id)
                  return (
                    <tr key={s.id}>
                      <td>{new Date(s.finished_at).toLocaleDateString()}</td>
                      <td>{b?.title ?? '已移除的书籍'}</td>
                      <td className="mono">
                        {s.wpm} {speedUnit(b)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <p>还没有训练记录。原型不会生成虚构的成绩。</p>
          )}
        </details>
      </section>
    )
  }

  const footer = (
    <footer className="prototype-footer">
      <span>Apace 十行</span>
      <span>阅读有度，理解有深。</span>
      <span>{view === 'train' ? '练习不入库' : '本地优先'}</span>
    </footer>
  )
  const props = {
    masthead,
    navigation,
    context: renderContext(),
    tools: renderTools(),
    footer,
    content: (
      <div
        className="prototype-view"
        key={`${variant}-${view}`}
        data-view={view}
      >
        {view === 'read'
          ? renderReading()
          : view === 'train'
            ? renderTraining()
            : renderLibrary()}
      </div>
    ),
  }
  return (
    <>
      <a className="prototype-skip" href="#prototype-content">
        跳到正文
      </a>
      <div className="prototype-viewport" ref={viewportRef}>
        {variant === 'A' ? (
          <VariantA {...props} />
        ) : variant === 'B' ? (
          <VariantB {...props} />
        ) : (
          <VariantC {...props} />
        )}
      </div>
      <div
        className="prototype-notice"
        role="status"
        data-visible={notice ? '' : undefined}
      >
        <Icon name="check" />
        {notice}
      </div>
      <details className="prototype-state">
        <summary>
          {variant} · {direction.name}
          <span>{direction.detail}</span>
        </summary>
        <pre>
          {JSON.stringify(
            {
              variant,
              view,
              book: book.title,
              source: books.length ? '本机（只读）' : '原创示例',
              mode: resolvedMode,
              font: font ?? direction.font,
              fontSize: size,
              lineHeight,
              width,
              speed,
              guided,
              paragraph: currentParagraph + 1,
              playing,
              step: currentStep + 1,
              notes: savedNotes.length,
              persistence: false,
            },
            null,
            2,
          )}
        </pre>
      </details>
      <PrototypeSwitcher
        current={variant}
        variants={VARIANTS}
        onChange={changeVariant}
        onExit={() => void navigate({ to: '/', search: {} })}
      />
    </>
  )
}
