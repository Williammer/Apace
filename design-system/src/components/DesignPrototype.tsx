// Throwaway UI study: reader-first, trainer-first and library-first layouts.
import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { Button } from './Button'
import { CheckRow } from './CheckRow'
import { Dialog } from './Dialog'
import { Field } from './Field'
import { ModeCard, ModeCardGroup } from './ModeCard'
import { Popover } from './Popover'
import { Select } from './Select'
import { Slider } from './Slider'
import { StepRow } from './StepRow'
import { Tooltip } from './Tooltip'
import { PrototypeSwitcher } from './PrototypeSwitcher'
import { PROTOTYPE_VARIANTS, type PrototypeVariant } from './prototype-variants'
import prototypeMark from '../../../assets/brand/apace-mark-light.svg'

interface PrototypeBook {
  id: string
  title: string
  text: string
  label?: string
}

const SAMPLE: PrototypeBook = {
  id: 'prototype-sample',
  title: '给阅读留一点空间',
  label: '演示文本',
  text: [
    '阅读之前',
    '把窗边的位置留给一本书，把接下来的几分钟留给自己。阅读不必从一个宏大的目标开始：一个清晰的问题，一段愿意停下来的文字，就足以让注意力重新聚拢。',
    '速度与理解',
    '速度是阅读的一个维度，却不是阅读的全部。面对熟悉的材料，我们可以试着加快节奏；遇到陌生的概念，也可以放慢脚步。重要的不是每一页都读得一样快，而是知道什么时候应该改变速度。',
    '留下一点余地',
    '读完一段，暂时把视线从文字上移开。试着用自己的话说出它讲了什么，再回到下一段。留出这样的小小间隙，理解就有机会跟上目光。',
  ].join('\n\n'),
}

const SAMPLE_BOOKS: PrototypeBook[] = [
  SAMPLE,
  {
    id: 'prototype-comprehension',
    title: '读得快，也读得懂',
    label: '演示文本',
    text: '读完之后\n\n合上书，试着说出刚才那一段的意思。如果能把复杂的句子转换成自己的语言，阅读就不只是目光经过纸面。\n\n选择节奏\n\n熟悉的内容可以略读，关键的论证值得慢读。把速度当作可以调整的工具，而不是每一次都必须突破的成绩。',
  },
  {
    id: 'prototype-pause',
    title: '在文字之间停一停',
    label: '演示文本',
    text: '短暂的停顿\n\n段落之间的空白，给我们一个整理思路的机会。前一段留下的问题，可以带到下一段；刚刚出现的新概念，也可以先用笔记留住。\n\n回到正文\n\n停顿不必很长。把一个问题写清楚，然后重新开始，文字就会从熟悉的地方继续展开。',
  },
  {
    id: 'prototype-attention',
    title: '留白里的注意力',
    label: '演示文本',
    text: '安静的界面\n\n当工具不再占据阅读的中心，注意力便有了一个明确的方向。需要调整的时候，让按钮出现；开始阅读的时候，让文字成为主角。\n\n自己的空间\n\n字号、行距与版心没有适合所有人的唯一答案。试着调整一点，再读上一段，找到自己愿意停留的舒适距离。',
  },
]

const MODE_NAMES: Record<string, string> = {
  rsvp: '逐词快闪',
  flash: '行组闪视',
  blackout: '整段涂黑',
}

interface PrototypeState {
  books: PrototypeBook[]
  book: PrototypeBook
  onBook: (id: string) => void
  mode: string
  onMode: (mode: string) => void
  speed: number
  onSpeed: (speed: number) => void
  fs: number
  onFs: (size: number) => void
  lh: number
  onLh: (height: number) => void
  measure: number
  onMeasure: (measure: number) => void
  running: boolean
  onRunning: () => void
  step: number
  onReset: () => void
  notes: boolean
  onNotes: () => void
  note: string
  onNote: (note: string) => void
  bookmark: boolean
  onBookmark: () => void
  guide: boolean
  onGuide: (guide: boolean) => void
  sessionCount: number
}

function ReadingPage({ state }: { state: PrototypeState }) {
  const paragraphs = state.book.text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .slice(0, 6)
  return (
    <section className="prototype-reading" id="prototype-reading">
      <div className="prototype-section-head">
        <span>{state.book.label ?? '本地材料'} · 阅读预览</span>
        <Button
          variant="link"
          active={state.bookmark}
          onClick={state.onBookmark}
          aria-label={state.bookmark ? '取消书签' : '添加书签'}
        >
          {state.bookmark ? '已加入书签' : '加入书签'}
        </Button>
      </div>
      <h1>{state.book.title}</h1>
      <p className="prototype-reading-deck">不急着读完，先让理解跟上目光。</p>
      <div className="prototype-reading-meta">
        <span>文字仅在本机 · 原文节选</span>
        <button
          type="button"
          onClick={state.onNotes}
          aria-expanded={state.notes}
        >
          {state.notes ? '收起笔记' : '写一则笔记'}
        </button>
      </div>
      <article
        className="prototype-prose"
        style={
          {
            '--prototype-font-size': `${state.fs}px`,
            '--prototype-line-height': state.lh,
            '--prototype-measure': `${state.measure}em`,
          } as CSSProperties
        }
      >
        {paragraphs.map((paragraph, i) =>
          paragraph.length < 30 ? (
            <h2 key={i}>{paragraph}</h2>
          ) : (
            <p key={i}>{paragraph}</p>
          ),
        )}
      </article>
      <div
        className="prototype-note"
        data-open={state.notes}
        inert={!state.notes}
      >
        <label htmlFor="prototype-note">阅读笔记</label>
        <textarea
          id="prototype-note"
          value={state.note}
          onChange={(event) => state.onNote(event.target.value)}
          placeholder="用自己的话，留下一点理解。"
          tabIndex={state.notes ? 0 : -1}
        />
        <span>仅在本次原型中保留，刷新后清空。</span>
      </div>
      <div className="prototype-reading-end">
        <span className="prototype-rule" />
        <span>到这里，停一停也很好。</span>
        <span className="prototype-rule" />
      </div>
    </section>
  )
}

function ReadingSettings({ state }: { state: PrototypeState }) {
  return (
    <section className="prototype-settings" aria-label="阅读版面设置">
      <div className="prototype-section-head">
        <h2>让文字适合你</h2>
        <span>Aa</span>
      </div>
      <label className="prototype-slider-row">
        <span>字号</span>
        <Slider
          value={state.fs}
          onValue={state.onFs}
          min={15}
          max={24}
          ariaLabel="阅读字号"
        />
        <output className="mono">{state.fs}px</output>
      </label>
      <label className="prototype-slider-row">
        <span>行距</span>
        <Slider
          value={state.lh}
          onValue={state.onLh}
          min={1.6}
          max={2.6}
          step={0.1}
          ariaLabel="阅读行距"
        />
        <output className="mono">{state.lh.toFixed(1)}</output>
      </label>
      <label className="prototype-slider-row">
        <span>版心</span>
        <Slider
          value={state.measure}
          onValue={state.onMeasure}
          min={24}
          max={36}
          ariaLabel="阅读版心"
        />
        <output className="mono">{state.measure}em</output>
      </label>
      <CheckRow
        label="显示训练定位线"
        checked={state.guide}
        onCheck={state.onGuide}
      />
      <Button
        variant="link"
        onClick={() => {
          state.onFs(18)
          state.onLh(2.1)
          state.onMeasure(32)
        }}
      >
        恢复舒适版面
      </Button>
    </section>
  )
}

function BookList({ state }: { state: PrototypeState }) {
  return (
    <section className="prototype-library" id="prototype-library">
      <div className="prototype-section-head">
        <h2>手边的书</h2>
        <span className="mono">{state.books.length} 本</span>
      </div>
      <div className="prototype-book-list">
        {state.books.map((book) => (
          <button
            type="button"
            key={book.id}
            className="prototype-book"
            onClick={() => state.onBook(book.id)}
            aria-pressed={book.id === state.book.id}
          >
            <span className="prototype-book-cover" aria-hidden="true">
              <span>{book.title}</span>
              <i>Apace 十行</i>
            </span>
            <span className="prototype-book-info">
              <strong>{book.title}</strong>
              <small>{book.label ?? '本地材料'}</small>
            </span>
            <span className="prototype-book-open" aria-hidden="true">
              ›
            </span>
          </button>
        ))}
      </div>
      <p className="prototype-caption">
        {state.books[0].id === SAMPLE.id
          ? '书库为空，使用原创演示文本。'
          : '读取真实书库；选择与书签不写入数据库。'}
      </p>
    </section>
  )
}

function TrainingPreview({ state }: { state: PrototypeState }) {
  const phrases = [
    '让目光',
    '找到自己的节奏',
    '快一点，或慢一点',
    '让理解跟上来',
  ]
  return (
    <section className="prototype-training" id="prototype-training">
      <div className="prototype-section-head">
        <h2>找一找阅读的节奏</h2>
        <span className="prototype-live">
          <i data-running={state.running} />
          {state.running ? '预览中' : '准备就绪'}
        </span>
      </div>
      <div
        className="prototype-stage"
        data-guide={state.guide}
        data-mode={state.mode}
      >
        <span className="prototype-stage-meta">
          {MODE_NAMES[state.mode]} · 节奏示意，不是正式训练
        </span>
        <div className="prototype-stage-text" key={state.step}>
          {state.mode === 'rsvp' ? (
            <span>{phrases[state.step % phrases.length]}</span>
          ) : state.mode === 'flash' ? (
            <span>
              让目光找到自己的节奏
              <br />
              让理解跟上来
            </span>
          ) : (
            <span>
              <span className={state.step % 2 ? 'prototype-blackout' : ''}>
                让目光找到自己的节奏
              </span>
              <br />
              快一点，或慢一点
            </span>
          )}
        </div>
        <span className="prototype-stage-foot mono">
          {state.speed} 字/分 · 每组 6 字的节奏
        </span>
      </div>
      <div className="prototype-training-controls">
        <Button variant="primary" inline onClick={state.onRunning}>
          {state.running ? '暂停预览' : '预览节奏'}
        </Button>
        <Button variant="quiet" onClick={state.onReset}>
          重置
        </Button>
        <span>不会生成训练记录</span>
      </div>
    </section>
  )
}

function TrainingSettings({ state }: { state: PrototypeState }) {
  return (
    <section className="prototype-training-settings">
      <h2>训练方式</h2>
      <ModeCardGroup value={state.mode} onValue={state.onMode}>
        <ModeCard value="rsvp" title="逐词快闪" desc="固定视点，感受文字节奏" />
        <ModeCard
          value="flash"
          title="行组闪视"
          desc="拓宽视幅，连贯读取整行"
        />
        <ModeCard value="blackout" title="整段涂黑" desc="保持前进，减少回视" />
      </ModeCardGroup>
      <StepRow
        label="节奏 · 字/分"
        value={state.speed}
        onSet={state.onSpeed}
        min={100}
        max={900}
        step={25}
      />
      <p className="prototype-caption">
        速度只是一个维度。正式训练还会记录你的理解与回忆。
      </p>
    </section>
  )
}

function ComponentWorkshop() {
  const [checked, setChecked] = useState(true)
  const [format, setFormat] = useState('epub')
  return (
    <details className="prototype-workshop">
      <summary>
        交互细节实验室 <span>按钮、输入、浮层与反馈</span>
      </summary>
      <div className="prototype-workshop-grid">
        <section>
          <h3>触摸与回应</h3>
          <div className="prototype-actions">
            <Button variant="quiet">悬停与按下</Button>
            <Button variant="quiet" disabled>
              不可用
            </Button>
            <Tooltip label="浮层出现与退出使用同一套节奏。">
              悬停查看提示
            </Tooltip>
          </div>
          <CheckRow
            label="保留阅读间隙"
            checked={checked}
            onCheck={setChecked}
          />
        </section>
        <section>
          <h3>输入与校验</h3>
          <Field
            label="材料名称"
            description="清空并移开焦点，查看错误状态。"
            defaultValue="我的阅读片段"
            validate={(value) => (value.trim() ? undefined : '请输入材料名称')}
          />
          <Select
            value={format}
            onValue={setFormat}
            ariaLabel="材料格式"
            options={['epub', 'pdf', 'txt']}
          />
        </section>
        <section>
          <h3>轻轻浮起</h3>
          <Popover trigger="打开浮层">
            <h3>留白也是阅读的一部分</h3>
            <p>双层阴影分离环境光与近处边缘；关闭时平滑收起。</p>
          </Popover>
          <Dialog
            trigger="打开对话框"
            title="暂停片刻"
            description="这是一个原型对话框。按 Escape 或点击关闭返回，不会改变你的数据。"
          />
        </section>
      </div>
    </details>
  )
}

function VariantA({ state }: { state: PrototypeState }) {
  return (
    <div className="prototype-layout prototype-layout-a">
      <aside className="prototype-margin">
        <span className="prototype-margin-title">阅读路径</span>
        <a href="#prototype-reading">正文</a>
        <a href="#prototype-training">节奏练习</a>
        <a href="#prototype-library">手边的书</a>
        <p>
          让工具退到边缘，
          <br />
          把空间还给文字。
        </p>
      </aside>
      <main>
        <ReadingPage state={state} />
        <TrainingPreview state={state} />
        <BookList state={state} />
      </main>
      <aside className="prototype-side">
        <ReadingSettings state={state} />
        <TrainingSettings state={state} />
        <div className="prototype-source-note">
          <h3>轻盈纸页</h3>
          <p>
            参考
            EasyRead：窄工具栏、细分隔线、克制的选中底色，让纸面和浮层拥有不同的深度。
          </p>
        </div>
      </aside>
    </div>
  )
}

function VariantB({ state }: { state: PrototypeState }) {
  return (
    <div className="prototype-layout prototype-layout-b">
      <aside className="prototype-desk-library">
        <div className="prototype-desk-title">
          <span>读</span>
          <h1>专注工作台</h1>
        </div>
        <BookList state={state} />
        <div className="prototype-source-note">
          <p>材料在左，节奏在中，参数在右。让每一个调整都有清楚的回应。</p>
        </div>
      </aside>
      <main>
        <div className="prototype-desk-heading">
          <div>
            <p>今天，从一段文字开始</p>
            <h1>{state.book.title}</h1>
          </div>
          <span className="prototype-local-tag">本地预览</span>
        </div>
        <TrainingPreview state={state} />
        <div className="prototype-readouts">
          <div>
            <span>当前节奏</span>
            <strong className="mono">
              {state.speed}
              <small> 字/分</small>
            </strong>
          </div>
          <div>
            <span>书库材料</span>
            <strong className="mono">
              {state.books.length}
              <small> 本</small>
            </strong>
          </div>
          <div>
            <span>已有训练记录</span>
            <strong className="mono">
              {state.sessionCount}
              <small> 次</small>
            </strong>
          </div>
        </div>
        <ReadingPage state={state} />
      </main>
      <aside className="prototype-side">
        <TrainingSettings state={state} />
        <ReadingSettings state={state} />
      </aside>
    </div>
  )
}

function VariantC({ state }: { state: PrototypeState }) {
  return (
    <main className="prototype-layout prototype-layout-c">
      <header className="prototype-collection-heading">
        <div>
          <span className="prototype-bookplate">Apace 的私人书房</span>
          <h1>把时间，留给好文字。</h1>
        </div>
        <p>
          阅读不必是一场竞赛。
          <br />
          挑一本书，慢慢找回专注。
        </p>
      </header>
      <BookList state={state} />
      <div className="prototype-collection-body">
        <ReadingPage state={state} />
        <aside className="prototype-side">
          <ReadingSettings state={state} />
          <TrainingPreview state={state} />
          <TrainingSettings state={state} />
        </aside>
      </div>
    </main>
  )
}

function usePreviewClock(running: boolean, speed: number) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(
      () => setStep((current) => current + 1),
      (60000 / speed) * 6,
    )
    return () => window.clearInterval(interval)
  }, [running, speed])
  return { step, reset: () => setStep(0) }
}

function usePrototypeState(books: PrototypeBook[], sessionCount: number) {
  const [bookId, setBookId] = useState<string>()
  const [dark, setDark] = useState(false)
  const [mode, setMode] = useState('rsvp')
  const [speed, setSpeed] = useState(350)
  const [fs, setFs] = useState(18)
  const [lh, setLh] = useState(2.1)
  const [measure, setMeasure] = useState(32)
  const [running, setRunning] = useState(false)
  const { step, reset } = usePreviewClock(running, speed)
  const [notes, setNotes] = useState(false)
  const [note, setNote] = useState('')
  const [bookmark, setBookmark] = useState(false)
  const [guide, setGuide] = useState(true)
  const materials = books.length ? books : SAMPLE_BOOKS
  const book = materials.find((b) => b.id === bookId) ?? materials[0]

  const state: PrototypeState = {
    books: materials,
    book,
    onBook: (id) => {
      setBookId(id)
      setBookmark(false)
    },
    mode,
    onMode: setMode,
    speed,
    onSpeed: setSpeed,
    fs,
    onFs: setFs,
    lh,
    onLh: setLh,
    measure,
    onMeasure: setMeasure,
    running,
    onRunning: () => setRunning((value) => !value),
    step,
    onReset: () => {
      setRunning(false)
      reset()
    },
    notes,
    onNotes: () => setNotes((value) => !value),
    note,
    onNote: setNote,
    bookmark,
    onBookmark: () => setBookmark((value) => !value),
    guide,
    onGuide: setGuide,
    sessionCount,
  }

  return { state, dark, onDark: () => setDark((value) => !value) }
}

function PrototypeHeader({
  dark,
  onDark,
  variant,
  onExit,
}: {
  dark: boolean
  onDark: () => void
  variant: PrototypeVariant
  onExit: () => void
}) {
  return (
    <header className="prototype-topbar">
      <button
        className="prototype-brand"
        type="button"
        onClick={onExit}
        aria-label="退出原型，返回 Apace"
      >
        <img src={prototypeMark} alt="" />
        <strong>Apace</strong>
        <span>十行</span>
      </button>
      <nav aria-label="原型页面区域">
        <a href="#prototype-reading">阅读</a>
        <a href="#prototype-training">训练</a>
        <a href="#prototype-library">书库</a>
      </nav>
      <div className="prototype-topbar-tools">
        <span className="prototype-topbar-name">
          {PROTOTYPE_VARIANTS.find((v) => v.key === variant)?.name}
        </span>
        <Button
          variant="quiet"
          onClick={onDark}
          aria-label={dark ? '切换浅色' : '切换深色'}
        >
          {dark ? '☀' : '☾'}
        </Button>
        <Button variant="quiet" onClick={onExit}>
          退出原型
        </Button>
      </div>
    </header>
  )
}

const VARIANT_LAYOUTS = { A: VariantA, B: VariantB, C: VariantC }

export function DesignPrototype({
  variant,
  books,
  sessionCount,
  onVariant,
  onExit,
}: {
  variant: PrototypeVariant
  books: PrototypeBook[]
  sessionCount: number
  onVariant: (variant: PrototypeVariant) => void
  onExit: () => void
}) {
  const { state, dark, onDark } = usePrototypeState(books, sessionCount)
  const Layout = VARIANT_LAYOUTS[variant]
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.prototype = variant
    root.dataset.prototypeMode = dark ? 'dark' : 'light'
    return () => {
      delete root.dataset.prototype
      delete root.dataset.prototypeMode
    }
  }, [variant, dark])
  if (!import.meta.env.DEV) return null
  return (
    <div className="design-prototype" data-variant={variant}>
      <PrototypeHeader
        dark={dark}
        onDark={onDark}
        variant={variant}
        onExit={onExit}
      />
      <div className="prototype-content" key={variant}>
        <Layout state={state} />
        <ComponentWorkshop />
        <footer className="prototype-footer">
          <span>Apace 十行 · 科学训练，安静阅读。</span>
          <span>开发原型 · 未确认的设计方向 · 数据不写回</span>
        </footer>
      </div>
      <PrototypeSwitcher
        current={variant}
        onVariant={onVariant}
        state={{
          source: books.length ? 'local-library' : 'original-demo',
          book: state.book.title,
          theme: dark ? 'dark' : 'light',
          mode: state.mode,
          speed: state.speed,
          fs: state.fs,
          lh: state.lh,
          measure: state.measure,
          running: state.running,
          step: state.step,
          bookmark: state.bookmark,
          guide: state.guide,
          notes: state.notes,
          note: state.note,
          sessionCount,
        }}
      />
    </div>
  )
}
