import type { ReactNode, Ref } from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { Button } from './Button'

// Trainer page shells (app copy, DS-decoupled): config card / fullscreen stage /
// result card. The session engine, per-tick stage writes and records stay with the
// app — these shells take intent callbacks and ref slots the app drives directly.

// ---- Config (flow C, step 2): how-to card with mode cards + steppers ----
export function TrainerConfig({
  heading,
  cardTitle,
  cardSub,
  onStart,
  startLabel = '开始训练',
  children,
  footer,
}: {
  heading: string
  cardTitle: string
  cardSub: string
  onStart: () => void
  startLabel?: string
  /** card body: mode cards + config rows + start-position row */
  children: ReactNode
  /** below the card (book switcher link) */
  footer?: ReactNode
}) {
  return (
    <div className="vc-root">
      <div className="vc-dots">
        <span className="vc-dot on" />
      </div>
      <div className="vc-h">{heading}</div>
      <div className="vc-card">
        <h2>{cardTitle}</h2>
        <div className="sub">{cardSub}</div>
        {children}
        <Button variant="primary" onClick={onStart}>
          {startLabel}
        </Button>
      </div>
      {footer}
    </div>
  )
}

// ---- Stage (fullscreen): exit bar + progress + flip zone with edge skips ----
// Refs are app-owned: the hot path writes the stage, progress bar and readouts
// directly every tick (no React), so they arrive as plain ref slots.
export function TrainerStage({
  onExit,
  title,
  stageRef,
  progRef,
  stateRef,
  charsRef,
  paused,
  playPop,
  onPlayPopEnd,
  onSkip,
  onToggleStage,
  skipWord,
  tcfgOpen,
  onToggleTcfg,
  tcfg,
}: {
  onExit: () => void
  title: string
  stageRef: Ref<HTMLDivElement>
  progRef: Ref<HTMLElement>
  stateRef: Ref<HTMLSpanElement>
  charsRef: Ref<HTMLSpanElement>
  paused: boolean
  playPop: number
  onPlayPopEnd: () => void
  onSkip: (dir: 1 | -1) => void
  onToggleStage: () => void
  skipWord: string
  tcfgOpen: boolean
  onToggleTcfg: () => void
  /** pause-panel config rows (the app's shared cfgRows) */
  tcfg: ReactNode
}) {
  return (
    <div className="vc-train">
      <div className="vtop">
        <BaseButton className="bk" onClick={onExit}>
          ‹ 退出
        </BaseButton>
        <span style={{ marginLeft: 'auto' }}>{title}</span>
        <span ref={stateRef} style={{ marginLeft: 12 }} aria-live="polite" />
        <span ref={charsRef} className="mono" style={{ marginLeft: 12 }} />
        {paused && (
          <div className="tcfgwrap">
            <BaseButton
              className="cfgbtn"
              aria-expanded={tcfgOpen}
              onClick={onToggleTcfg}
            >
              配置
            </BaseButton>
            {tcfgOpen && (
              <div className="rd-cfg tcfg" role="group" aria-label="训练配置">
                <h4>训练配置 · 即时生效</h4>
                {tcfg}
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
        <BaseButton
          className="edge l"
          aria-label={`后退${skipWord}`}
          onClick={(e) => {
            e.stopPropagation()
            e.currentTarget.blur()
            onSkip(-1)
          }}
        >
          ‹
        </BaseButton>
        <div
          className="stg"
          ref={stageRef}
          role="button"
          tabIndex={0}
          aria-label="暂停/继续训练"
          onClick={onToggleStage}
          onKeyDown={(e) => {
            // Space/Enter activate this focused control; stop propagation so the window Space listener doesn't double-fire
            if (e.code === 'Space' || e.key === 'Enter') {
              e.preventDefault()
              e.stopPropagation()
              onToggleStage()
            }
          }}
        />
        <BaseButton
          className="edge r"
          aria-label={`前进${skipWord}`}
          onClick={(e) => {
            e.stopPropagation()
            e.currentTarget.blur()
            onSkip(1)
          }}
        >
          ›
        </BaseButton>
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
            onAnimationEnd={onPlayPopEnd}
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

// ---- Result: big readout + facts + rating/quiz slots + actions ----
export function TrainerResult({
  heading,
  big,
  cap,
  facts,
  rating,
  quiz,
  onAgain,
  onSwap,
}: {
  heading: string
  big: ReactNode
  cap: ReactNode
  /** the facts row (time / total / mode / theme) */
  facts: ReactNode
  /** star rating + its labels */
  rating?: ReactNode
  /** quiz zone */
  quiz?: ReactNode
  onAgain: () => void
  onSwap: () => void
}) {
  return (
    <div className="vc-root">
      <div className="vc-dots">
        <span className="vc-dot on" />
      </div>
      <div className="vc-h">{heading}</div>
      <div className="vc-card vc-res">
        <div className="big">{big}</div>
        <div className="cap">{cap}</div>
        <div className="row">{facts}</div>
        {rating}
        {quiz}
        <div className="btns">
          <BaseButton className="again" onClick={onAgain}>
            再来一遍
          </BaseButton>
          <BaseButton className="swap" onClick={onSwap}>
            换一本书
          </BaseButton>
        </div>
      </div>
    </div>
  )
}
