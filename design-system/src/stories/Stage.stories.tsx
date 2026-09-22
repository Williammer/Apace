import { useEffect, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useStopwatch } from '../components/useStopwatch'
import {
  blackoutView,
  blkStepMs,
  flashView,
  fitBlkPage,
  guideHl,
  renderStageView,
  rsvpView,
  updateGuide,
  type StageCfg,
  type StageSession,
  type StageStep,
} from '../components/Stage'
import { unitLen } from '../lib/units'

// Interactive playground for the imperative stage engine (components/Stage.ts).
// The app drives these same functions from its Session every tick; here a mock
// session with a virtual clock drives them, so the guide calibration can be
// tuned, paused and inspected without the whole trainer.

const SAMPLE = [
  '严冬的一个清晨，试验段落从这里开始推进。',
  '第二段继续补充内容，用来观察已读段落涂黑的效果与当前段左侧的浮动竖条。',
  '短段。',
  '第四段收尾，验证页面驻留与逐词引导在合并段落上的表现。',
]

const stepsOf = (paras: string[]): StageStep[] =>
  paras.map((s) => ({ s, u: unitLen(s) }))

interface HarnessProps {
  mode: 'blackout'
  secPerLineBlk: number
  fontBlk: number
  blkGuide: boolean
  blkDim: boolean
  paras: string[]
}

const CPL = 42 // the harness stage's line capacity (matches the mock session below)

// One blackout run: rebuilds the page on step/config changes, updates the guide on rAF
function BlackoutHarness({
  secPerLineBlk,
  fontBlk,
  blkGuide,
  blkDim,
  paras,
}: HarnessProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const steps = stepsOf(paras)
  // Pause-aware step clock (DS useStopwatch): start() doubles as the per-step reset
  const sw = useStopwatch()
  useEffect(() => {
    sw.start() // mount only: begin the first step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cfg: StageCfg = {
    mode: 'blackout',
    font: 56,
    fontBlk,
    lift: 0,
    lines: 3,
    secPerLineBlk,
    blkGuide,
    blkDim,
  }
  const stepElapsed = sw.ms
  // The stay window every guide paces off — same math the app's session timer uses
  const windowMs = () =>
    blkStepMs(steps[Math.min(idx, steps.length - 1)].s, secPerLineBlk, CPL)

  // Full rebuild on step/config change (the app does this on every emit)
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const s: StageSession = {
      book: { cjk: true },
      mode: 'blackout',
      steps,
      idx: Math.min(idx, steps.length - 1),
      cpl: CPL,
      state: 'running',
      stepElapsed,
    }
    host.innerHTML = ''
    renderStageView(host, s, cfg)
  }, [idx, secPerLineBlk, fontBlk, blkGuide, blkDim, paras])

  // Guide ticks + step advance
  useEffect(() => {
    if (!sw.running) return
    let raf = 0
    const loop = () => {
      const host = hostRef.current
      if (host) {
        if (blkGuide)
          updateGuide(
            host,
            {
              steps,
              idx: Math.min(idx, steps.length - 1),
              stepElapsed,
              cpl: CPL,
            },
            cfg,
          )
        if (stepElapsed() >= windowMs()) {
          sw.start() // reset for the next step
          setIdx((i) => (i + 1) % steps.length)
          return // the idx effect rebuilds; loop resumes there
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sw.running, idx, secPerLineBlk, fontBlk, blkGuide, blkDim, paras])

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={() => (sw.running ? sw.pause() : sw.resume())}>
          {sw.running ? '⏸ 暂停' : '▶ 播放'}
        </button>
        <span className="mono" style={{ fontSize: 12 }}>
          段 {Math.min(idx, steps.length - 1) + 1}/{steps.length} · 亮{' '}
          {(() => {
            const st = steps[Math.min(idx, steps.length - 1)]
            return guideHl(st.u, stepElapsed(), windowMs())
          })()}
          /{steps[Math.min(idx, steps.length - 1)]?.u ?? 0}
        </span>
      </div>
      <div
        ref={hostRef}
        className="stg"
        style={{
          height: 380,
          overflow: 'auto',
          border: '1px solid currentColor',
          opacity: 0.9,
        }}
      />
    </div>
  )
}

const meta: Meta<HarnessProps> = {
  title: 'App chrome/Stage engine',
  component: BlackoutHarness,
  parameters: { layout: 'padded' },
}
export default meta

export const BlackoutGuide: StoryObj<HarnessProps> = {
  args: {
    mode: 'blackout',
    secPerLineBlk: 1,
    fontBlk: 18,
    blkGuide: true,
    blkDim: true,
    paras: SAMPLE,
  },
}

// Static pass over all three view engines — the shapes the trainer renders per tick
export const Views = {
  render: () => {
    const rsvp = rsvpView('试验的定位文字', { lift: 0 })
    const flash = flashView(
      { steps: stepsOf(SAMPLE.slice(0, 2)), idx: 0 },
      { font: 30, lines: 2, lift: 0 },
      560,
    )
    const blk = blackoutView(
      {
        book: { cjk: true },
        mode: 'blackout',
        steps: stepsOf(SAMPLE),
        idx: 2,
        cpl: 42,
        state: 'running',
        stepElapsed: () => 900,
      },
      { secPerLineBlk: 1, blkGuide: true, blkDim: true },
      { fs: 16, lh: 1.8 },
    )
    const cells: [string, HTMLElement][] = [
      ['rsvpView（ORP 定位）', rsvp],
      ['flashView（行组）', flash],
      ['blackoutView（整段 + 引导）', blk],
    ]
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        {cells.map(([label, el]) => (
          <div key={label} style={{ display: 'grid', gap: 4 }}>
            <b style={{ fontSize: 12 }}>{label}</b>
            <Host el={el} />
          </div>
        ))}
      </div>
    )
  },
}

function Host({ el }: { el: HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = ref.current
    if (!host) return
    host.innerHTML = ''
    host.append(el)
    if (el.classList.contains('stg-blkpage')) fitBlkPage(host, el, 1.8)
  }, [el])
  return (
    <div
      ref={ref}
      className="stg"
      style={{ minHeight: 120, display: 'grid' }}
    />
  )
}
