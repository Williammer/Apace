import { useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { Button as BaseButton } from '@base-ui/react/button'

// Daily reader page shell (app copy, DS-decoupled): sticky top bar (title/meta +
// timer controls + layout popover) above a serif paragraph list, with a trailing
// note. Data, persistence and scoring stay with the app — this shell renders state
// and reports intents: onToggleTimer/onSettle/onStep/onCfg/onParagraphClick.
export interface ReaderCfg {
  /** line-height (1.6–2.8) */
  lh: number
  /** font size px (14–24) */
  fs: number
  /** page width px (560–960) */
  w: number
}

export interface ReaderTiming {
  elapsedSec: number
  running: boolean
  paused: boolean
}

// Rich import blocks (EPUB first): plain data the DS renders — never an HTML string,
// so no sanitizer is involved. Marks are code-unit [start, end) ranges over `text`
// in the same UTF-16 space the app's starts[]/unit offsets use.
export interface ReaderMarks {
  b?: [number, number][]
  i?: [number, number][]
}
export interface ReaderBlock {
  type: 'h' | 'p' | 'quote' | 'li' | 'img'
  level?: 1 | 2 | 3 // h only
  text: string // plain text; '' for img
  marks?: ReaderMarks
  asset?: string // img: id the host resolves to an object URL
  alt?: string
}

const CFG_ROWS = [
  { key: 'lh' as const, label: '行高', min: 1.6, max: 2.8, step: 0.1 },
  { key: 'fs' as const, label: '字号', min: 14, max: 24, step: 1 },
  { key: 'w' as const, label: '页宽', min: 560, max: 960, step: 40 },
]

function fmtSec(sec: number): string {
  const s = Math.floor(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function timerLabel(t: { running: boolean; paused: boolean }): string {
  if (!t.running) return '计时阅读'
  return t.paused ? '已暂停 · 继续' : '计时中'
}

function fmtVal(key: 'lh' | 'fs' | 'w', cfg: ReaderCfg): string {
  return key === 'lh' ? cfg.lh.toFixed(1) : `${cfg[key]}px`
}

// Layout popover (Aa): line-height / font size / page width, −/value/+ rows
function LayoutPopover({
  cfg,
  onCfg,
}: {
  cfg: ReaderCfg
  onCfg: (patch: Partial<ReaderCfg>) => void
}) {
  const [open, setOpen] = useState(false)
  const bump = (r: (typeof CFG_ROWS)[number], dir: 1 | -1) => {
    const v = dir < 0 ? cfg[r.key] - r.step : cfg[r.key] + r.step
    const clamped = Math.min(r.max, Math.max(r.min, +v.toFixed(1)))
    onCfg({ [r.key]: clamped } as Partial<ReaderCfg>)
  }
  return (
    <span className="rd-cfgwrap">
      <BaseButton
        className={`tgl${open ? ' on' : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Aa
      </BaseButton>
      {open && (
        <div className="rd-cfg" role="group" aria-label="版面设置">
          <h4>版面</h4>
          {CFG_ROWS.map((r) => (
            <div className="row" key={r.key}>
              <span>{r.label}</span>
              <span className="ctr">
                <BaseButton
                  aria-label={`减小${r.label}`}
                  onClick={() => bump(r, -1)}
                >
                  −
                </BaseButton>
                <b className="mono">{fmtVal(r.key, cfg)}</b>
                <BaseButton
                  aria-label={`增大${r.label}`}
                  onClick={() => bump(r, 1)}
                >
                  +
                </BaseButton>
              </span>
            </div>
          ))}
        </div>
      )}
    </span>
  )
}

// Timer cluster: readout + toggle (start / running / paused-resume) + settle
function TimerControls({
  timing,
  onToggleTimer,
  onSettle,
}: {
  timing: ReaderTiming
  onToggleTimer: () => void
  onSettle?: () => void
}) {
  return (
    <>
      <span className="mono tmr" aria-live="off">
        {fmtSec(timing.elapsedSec)}
      </span>
      <BaseButton
        className={`tgl${timing.running && !timing.paused ? ' on' : ''}`}
        aria-pressed={timing.running}
        onClick={onToggleTimer}
      >
        {timerLabel(timing)}
      </BaseButton>
      {timing.running && onSettle && (
        <BaseButton className="tgl settle" onClick={onSettle}>
          读完结算
        </BaseButton>
      )}
    </>
  )
}

// Inline marks -> nodes: split the text at every range boundary; a segment is
// bold/italic when some range spans it whole (adjacent ranges merge naturally)
function marked(text: string, marks?: ReaderMarks): ReactNode {
  const b = marks?.b
  const i = marks?.i
  if ((!b || !b.length) && (!i || !i.length)) return text
  const cuts = new Set<number>([0, text.length])
  for (const [s, e] of [...(b ?? []), ...(i ?? [])]) {
    cuts.add(s)
    cuts.add(e)
  }
  const pts = [...cuts].sort((x, y) => x - y)
  const out: ReactNode[] = []
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k]
    const z = pts[k + 1]
    let seg: ReactNode = text.slice(a, z)
    if (!seg) continue
    if (b?.some(([s, e]) => s <= a && e >= z)) seg = <b key={`b${k}`}>{seg}</b>
    if (i?.some(([s, e]) => s <= a && e >= z)) seg = <i key={`i${k}`}>{seg}</i>
    out.push(seg)
  }
  return out.length === 1 ? out[0] : out
}

// Serif paragraph list: click / Enter / Space reports the paragraph index.
// data-para on every child is the scroll contract: the host's onScroll walk reads
// it instead of assuming child index == paragraph index (rich lists interleave figures).
function ParagraphList({
  paragraphs,
  current,
  onParagraphClick,
  articleRef,
  style,
}: {
  paragraphs: string[]
  current: number
  onParagraphClick?: (index: number) => void
  articleRef?: Ref<HTMLElement>
  style?: CSSProperties
}) {
  return (
    <article className="rplist" ref={articleRef} style={style}>
      {paragraphs.map((p, i) => (
        <p
          key={i}
          data-para={i}
          role="button"
          className={`rp${current === i ? ' sel' : ''}`}
          tabIndex={0}
          onClick={() => onParagraphClick?.(i)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onParagraphClick?.(i)
            }
          }}
        >
          {p}
        </p>
      ))}
    </article>
  )
}

// Rich block list (imported books): text blocks keep the paragraph click/index
// contract — their rank among text blocks equals the host's paragraph index; a
// figure sits between paragraphs and anchors to the preceding paragraph via
// data-para, so it never claims reading progress of its own.
function RichList({
  blocks,
  current,
  onParagraphClick,
  articleRef,
  style,
  resolveAsset,
}: {
  blocks: ReaderBlock[]
  current: number
  onParagraphClick?: (index: number) => void
  articleRef?: Ref<HTMLElement>
  style?: CSSProperties
  resolveAsset?: (asset: string) => string | undefined
}) {
  let para = -1
  return (
    <article className="rplist" ref={articleRef} style={style}>
      {blocks.map((b, idx) => {
        if (b.type === 'img') {
          // no asset stored (cap/unsupported) and no alt: nothing meaningful to show
          if (!b.asset && !b.alt) return null
          const src = b.asset ? resolveAsset?.(b.asset) : undefined
          return (
            <figure className="rpfig" data-para={Math.max(para, 0)} key={idx}>
              {src ? (
                <img src={src} alt={b.alt ?? ''} loading="lazy" />
              ) : b.alt ? (
                <figcaption className="rpfig-cap">{b.alt}</figcaption>
              ) : null}
            </figure>
          )
        }
        const k = ++para
        return (
          <p
            key={idx}
            data-para={k}
            role="button"
            className={`rp${b.type === 'h' ? ` rph rph${b.level ?? 2}` : ''}${
              b.type === 'quote' ? ' rpq' : ''
            }${current === k ? ' sel' : ''}`}
            tabIndex={0}
            onClick={() => onParagraphClick?.(k)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onParagraphClick?.(k)
              }
            }}
          >
            {marked(b.text, b.marks)}
          </p>
        )
      })}
    </article>
  )
}

export function Reader({
  title,
  meta,
  paragraphs,
  blocks,
  resolveAsset,
  cfg,
  onCfg,
  topBar,
  tools,
  timing,
  onToggleTimer,
  onSettle,
  current = -1,
  onStep,
  onParagraphClick,
  articleRef,
}: {
  title: string
  meta: string
  paragraphs: string[]
  /** rich import blocks; present -> rendered instead of `paragraphs` (paragraphs stay the offset space) */
  blocks?: ReaderBlock[]
  /** asset id -> object URL, owned by the host (create/revoke around the book) */
  resolveAsset?: (asset: string) => string | undefined
  cfg: ReaderCfg
  onCfg: (patch: Partial<ReaderCfg>) => void
  timing?: ReaderTiming
  onToggleTimer?: () => void
  onSettle?: () => void
  /** index of the current paragraph (-1 none): rp highlight + prev/next anchor */
  current?: number
  /** prev/next page intent; the host scrolls (one reading viewport per step, keeps its own notion of current) */
  onStep?: (dir: 1 | -1) => void
  onParagraphClick?: (index: number) => void
  articleRef?: Ref<HTMLElement>
  /** sticky-zone content above the tool row (the app's tab bar) */
  topBar?: ReactNode
  /** extra controls appended to the tool row (before Aa): hosts mount popovers here */
  tools?: ReactNode
}) {
  return (
    <>
      <div className="rd-top">
        {topBar}
        <div className="rtools">
          <span className="t">{title}</span>
          <span className="by mono">{meta}</span>
          <span className="sp" />
          {onStep && (
            <BaseButton
              className="tgl"
              aria-label="上一页"
              onClick={() => onStep(-1)}
            >
              ‹
            </BaseButton>
          )}
          {onStep && (
            <BaseButton
              className="tgl"
              aria-label="下一页"
              onClick={() => onStep(1)}
            >
              ›
            </BaseButton>
          )}
          {timing && onToggleTimer && (
            <TimerControls
              timing={timing}
              onToggleTimer={onToggleTimer}
              onSettle={onSettle}
            />
          )}
          {tools}
          <LayoutPopover cfg={cfg} onCfg={onCfg} />
        </div>
      </div>

      {blocks ? (
        <RichList
          blocks={blocks}
          current={current}
          onParagraphClick={onParagraphClick}
          articleRef={articleRef}
          style={{
            fontSize: cfg.fs,
            lineHeight: cfg.lh,
            width: `min(94vw, ${cfg.w}px)`,
          }}
          resolveAsset={resolveAsset}
        />
      ) : (
        <ParagraphList
          paragraphs={paragraphs}
          current={current}
          onParagraphClick={onParagraphClick}
          articleRef={articleRef}
          style={{
            fontSize: cfg.fs,
            lineHeight: cfg.lh,
            width: `min(94vw, ${cfg.w}px)`,
          }}
        />
      )}
      <p className="rd-note">点任意段落看伴读要点 · 无压力模式不评分</p>
    </>
  )
}
