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

// Serif paragraph list: click / Enter / Space reports the paragraph index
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

export function Reader({
  title,
  meta,
  paragraphs,
  cfg,
  onCfg,
  topBar,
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
          <LayoutPopover cfg={cfg} onCfg={onCfg} />
        </div>
      </div>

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
      <p className="rd-note">点任意段落看伴读要点 · 无压力模式不评分</p>
    </>
  )
}
