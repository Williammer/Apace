import { describe, expect, it, beforeAll } from 'vitest'
import {
  blackoutView,
  blkLines,
  blkStepMs,
  blkWorstFit,
  flashView,
  guideHl,
  guideParas,
  renderStageView,
  rsvpView,
  updateGuide,
  type StageSession,
  type StageStep,
} from './Stage'

// jsdom has no scrollIntoView; the blackout fallback path calls it
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
})

// Guide pace: word k lights at k × (duration / words) — word 0 lights the instant the
// paragraph flips, the last word just before the flip (no dead beat at the switch)
describe('guideHl (word-by-word guide calibration)', () => {
  const D = 1000 // one-second stay window
  it('at the flip (elapsed 0) exactly one word is lit', () => {
    expect(guideHl(10, 0, D)).toBe(1)
    expect(guideHl(1, 0, D)).toBe(1)
  })
  it('word k lights at k × duration/words: u=10 lights word 5 at 500ms', () => {
    expect(guideHl(10, 499, D)).toBe(5) // words 0..4
    expect(guideHl(10, 500, D)).toBe(6) // word 5 joins
  })
  it('clamps to all words at and after the step end', () => {
    expect(guideHl(10, D, D)).toBe(10)
    expect(guideHl(10, D * 3, D)).toBe(10)
  })
  it('monotonic in elapsed, degenerate window guard', () => {
    let prev = 0
    for (let t = 0; t <= D; t += 50) {
      const hl = guideHl(20, t, D)
      expect(hl).toBeGreaterThanOrEqual(prev)
      prev = hl
    }
    expect(guideHl(5, 100, 0)).toBeGreaterThanOrEqual(1) // window 0 guarded, never NaN
  })
})

// The single blackout timebase: paragraph flips, the word guide and the left
// pointer bar all pace off blkStepMs — these pins keep that contract measurable
describe('blkLines / blkStepMs (per-line stay window)', () => {
  it('estimates wrapped display lines per sub-paragraph', () => {
    expect(blkLines('一'.repeat(90), 42)).toBe(3) // ceil(90/42)
    expect(blkLines('短段。', 42)).toBe(1)
    expect(blkLines('甲段。\n\n乙段。', 42)).toBe(2) // merged one-liners = two visual lines
    expect(blkLines('任何内容', 0)).toBe(1) // unknown capacity degrades to one line
  })
  it('stay window = display lines × per-line seconds', () => {
    expect(blkStepMs('一'.repeat(90), 0.1, 42)).toBe(300)
    expect(blkStepMs('短段。', 2, 42)).toBe(2000)
  })
  it('the guide completes exactly at the flip — one clock, no dead beat', () => {
    const s = '一'.repeat(90)
    const w = blkStepMs(s, 0.5, 42) // 3 lines × 0.5s
    expect(w).toBe(1500)
    expect(guideHl(90, w - 1, w)).toBe(90) // last unit lit just before the flip
    expect(guideHl(90, w, w)).toBe(90) // and at it — the paragraph changes, not the highlight
  })
})

describe('guideParas (unit spans with kinsoku-safe punctuation riding along)', () => {
  it('wraps each unit in a .u span with a sequential data-i; .gu up to hl', () => {
    const ps = guideParas('严寒，回到', 2)
    const spans = ps[0].querySelectorAll<HTMLElement>('span.u')
    expect(spans).toHaveLength(4)
    expect([...spans].map((s) => s.dataset.i)).toEqual(['0', '1', '2', '3'])
    expect([...spans].map((s) => s.className)).toEqual([
      'u gu',
      'u gu',
      'u',
      'u',
    ])
    // full-width comma is 0-unit: it rides inside the previous span, never split
    expect(spans[1].textContent).toBe('寒，')
    expect(ps[0].className).toBe('blk')
  })
  it('a merged step splits back into one <p> per original paragraph', () => {
    const ps = guideParas('甲段落。\n\n乙段落。', 99)
    expect(ps).toHaveLength(2)
    expect(ps[0].textContent).toBe('甲段落。')
    expect(ps[1].textContent).toBe('乙段落。')
    // the index continues across the paragraph boundary (one guide timeline)
    const all = ps.flatMap((p) => [...p.querySelectorAll('span.u')])
    expect(all).toHaveLength(8) // 4 units per paragraph (。 counts as one)
    expect(all.map((s) => s.dataset.i)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
    ])
  })
})

const mkSession = (
  steps: StageStep[],
  idx: number,
  stepElapsed: number,
): StageSession => ({
  book: { cjk: true },
  mode: 'blackout',
  steps,
  idx,
  cpl: 42,
  state: 'running',
  stepElapsed: () => stepElapsed,
})

// u values are the module's own count (CJK char = 1, 。 = 1) — verified, not hand-counted
const STEPS: StageStep[] = [
  { s: '第一段内容在这里。', u: 9 },
  { s: '第二段接着推进。', u: 8 },
  { s: '第三段收尾完成。', u: 8 },
]

describe('blackoutView (page residency and paragraph states)', () => {
  const cfg = { secPerLineBlk: 2, blkGuide: false, blkDim: true }
  it('past = done band, current = cur, upcoming = todo; blkDim off keeps past as todo', () => {
    const el = blackoutView(mkSession(STEPS, 1, 0), cfg, { fs: 18, lh: 1.8 })
    const groups = [...el.querySelectorAll<HTMLElement>('.blkg')]
    expect(groups.map((g) => g.className)).toEqual([
      'blkg done',
      'blkg cur',
      'blkg todo',
    ])
    const off = blackoutView(
      mkSession(STEPS, 1, 0),
      { ...cfg, blkDim: false },
      { fs: 18, lh: 1.8 },
    )
    expect(off.querySelectorAll('.blkg')[0].className).toBe('blkg todo')
    expect(el.className).toBe('stg-blkpage')
  })
  it('guide on: current group renders unit spans sized by the calibration', () => {
    const el = blackoutView(
      mkSession(STEPS, 1, 1000), // halfway through the 2s stay (1 line × 2s at cpl 42)
      { ...cfg, blkGuide: true },
      { fs: 18, lh: 1.8 },
    )
    const u = STEPS[1].u
    const lit = el.querySelectorAll('.blkg.cur .u.gu')
    expect(lit.length).toBe(guideHl(u, 1000, blkStepMs(STEPS[1].s, 2, 42)))
    expect(el.querySelectorAll('.blkg.cur .u').length).toBe(u)
  })
})

describe('updateGuide (incremental class flips, no rebuild)', () => {
  it('advances the highlight as stepElapsed grows, only inside the current group', () => {
    const host = document.createElement('div')
    let elapsed = 0
    const s = { ...mkSession(STEPS, 1, 0), stepElapsed: () => elapsed }
    host.append(
      blackoutView(
        s,
        { secPerLineBlk: 2, blkGuide: true, blkDim: true },
        { fs: 18, lh: 1.8 },
      ),
    )
    const cfg = { blkGuide: true, secPerLineBlk: 2 }
    const u = STEPS[1].u
    const lit = () => host.querySelectorAll('.blkg.cur .u.gu').length
    expect(lit()).toBe(1) // word 0 at the flip
    elapsed = 1029
    updateGuide(host, s, cfg)
    expect(lit()).toBe(guideHl(u, 1029, blkStepMs(STEPS[1].s, 2, 42)))
    elapsed = 99999
    updateGuide(host, s, cfg)
    expect(lit()).toBe(u) // full sweep, clamped
  })
  it('guide off: no-op', () => {
    const host = document.createElement('div')
    const s = mkSession(STEPS, 1, 0)
    host.append(
      blackoutView(
        s,
        { secPerLineBlk: 2, blkGuide: false, blkDim: true },
        { fs: 18, lh: 1.8 },
      ),
    )
    updateGuide(host, s, { blkGuide: false, secPerLineBlk: 2 })
    expect(host.querySelector('.u')).toBeNull()
  })
})

describe('rsvpView (ORP key character pinned on the stage axis)', () => {
  it('splits around the ORP char: .a before / .pv the pivot / .c after, lift moves the block', () => {
    const el = rsvpView('严冬的一个清晨', { lift: 24 })
    expect(el.className).toBe('w')
    expect(el.style.transform).toBe('translateY(-24px)')
    const pv = el.querySelector('span.pv')
    expect(pv?.textContent).toBe('的') // floor(7 * 0.35) = 2
    expect(el.querySelector('span.a')?.textContent).toBe('严冬')
    expect(el.querySelector('span.c')?.textContent).toBe('一个清晨')
  })
  it('short strings pivot at the first char; a single char is all pivot', () => {
    expect(
      rsvpView('abc', { lift: 0 }).querySelector('span.pv')?.textContent,
    ).toBe('b')
    const two = rsvpView('ab', { lift: 0 })
    expect(two.querySelector('span.pv')?.textContent).toBe('a') // len 2: pivot index 0
    expect(two.querySelector('span.c')?.textContent).toBe('b')
    expect(
      rsvpView('x', { lift: 0 }).querySelector('span.pv')?.textContent,
    ).toBe('x')
  })
})

describe('flashView (group fully lit, font fit to the widest line)', () => {
  it('renders cfg.lines rows and clamps the font size to the widest line', () => {
    const steps = [
      { s: '一二三四五六七', u: 7 },
      { s: '短', u: 1 },
    ]
    const el = flashView(
      { steps, idx: 0 },
      { font: 56, lines: 2, lift: 12 },
      100,
    )
    expect(el.className).toBe('stg-flash')
    expect(el.style.transform).toBe('translateY(-12px)')
    const lines = [...el.querySelectorAll('div.ln')].map((l) => l.textContent)
    expect(lines).toEqual(['一二三四五六七', '短'])
    // (100 - 16) / 7 = 12 -> clamped up from below by the 12px floor, down from font 56
    expect(el.style.fontSize).toBe('12px')
  })
  it('wide stage keeps the configured font when lines are narrow', () => {
    const el = flashView(
      { steps: [{ s: '短句', u: 2 }], idx: 0 },
      { font: 40, lines: 3, lift: 0 },
      560,
    )
    expect(el.style.fontSize).toBe('40px')
  })
})

describe('blkWorstFit (uniform font, line-height ladder against the worst page)', () => {
  const steps = Array.from({ length: 12 }, () => ({ s: 'x', u: 42 }))
  it('empty steps or non-positive height fall back to the default fit', () => {
    expect(blkWorstFit(0, { steps: [], cpl: 42 }, { fontBlk: 20 })).toEqual({
      fs: 20,
      lh: 1.8,
    })
    expect(blkWorstFit(-5, { steps, cpl: 42 }, { fontBlk: 20 })).toEqual({
      fs: 20,
      lh: 1.8,
    })
    expect(blkWorstFit(1000, { steps: [], cpl: 42 }, { fontBlk: 20 })).toEqual({
      fs: 20,
      lh: 1.8,
    })
  })
  it('squeezes line-height only — the font always stays cfg.fontBlk', () => {
    const fit = blkWorstFit(400, { steps, cpl: 42 }, { fontBlk: 18 })
    expect(fit.fs).toBe(18)
    expect(fit.lh).toBeLessThanOrEqual(1.8)
    // worst window: 10 x ceil(42/42) = 10 lines + 8 gap-em -> 18*(10*lh+8) <= 396
    expect(18 * (10 * fit.lh + 8)).toBeLessThanOrEqual(396)
    const overflow = blkWorstFit(60, { steps, cpl: 42 }, { fontBlk: 18 })
    expect(overflow).toEqual({ fs: 18, lh: 1.3 }) // below the ladder: page scrolls instead
  })
})

describe('renderStageView (per-mode dispatch into the stage element)', () => {
  const mk = (mode: string, idx = 0): StageSession => ({
    book: { cjk: true },
    mode,
    steps: [
      { s: '严冬的一个清晨', u: 7 },
      { s: '第二段。', u: 4 },
    ],
    idx,
    cpl: 42,
    state: 'running',
    stepElapsed: () => 0,
  })
  const cfg = {
    mode: 'rsvp',
    font: 40,
    fontBlk: 18,
    lift: 0,
    lines: 2,
    secPerLineBlk: 2,
    blkGuide: true,
    blkDim: true,
  }
  it('rsvp renders the ORP word view', () => {
    const host = document.createElement('div')
    renderStageView(host, mk('rsvp'), cfg)
    expect(host.querySelector('.w .pv')).toBeTruthy()
  })
  it('flash renders the line group', () => {
    const host = document.createElement('div')
    renderStageView(host, mk('flash'), cfg)
    expect(host.querySelector('.stg-flash .ln')).toBeTruthy()
  })
  it('blackout renders the paragraph page; a missing step renders the ellipsis hint', () => {
    const host = document.createElement('div')
    renderStageView(host, mk('blackout', 1), cfg)
    expect(host.querySelector('.stg-blkpage .blkg.cur')).toBeTruthy()
    const end = document.createElement('div')
    renderStageView(end, { ...mk('rsvp'), idx: 9 }, cfg)
    expect(end.querySelector('.hint')?.textContent).toBe('…')
  })
})
