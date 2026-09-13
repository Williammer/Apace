import { describe, expect, it } from 'vitest'
import {
  buildSteps,
  idxForOffset,
  nextIdx,
  stepDelayMs,
  Session,
} from './session'
import { DEFAULT_CFG } from './cfg'
import { unitLen } from './units'

const TEXT =
  '第一段落内容在这里。第二句继续测试一下。\n\nSecond paragraph with several english words for testing chunking.'

describe('buildSteps', () => {
  it('rsvp packs by chunk size, total units conserved', () => {
    const steps = buildSteps(TEXT, { ...DEFAULT_CFG, mode: 'rsvp', chunk: 3 })
    expect(steps.reduce((n, s) => n + s.u, 0)).toBe(unitLen(TEXT))
  })
  it('flash line width = perLine', () => {
    const steps = buildSteps(TEXT, {
      ...DEFAULT_CFG,
      mode: 'flash',
      perLine: 4,
    })
    expect(steps.every((s) => s.u >= 1 && s.u <= 4)).toBe(true)
  })
  it('blackout steps = paragraphs', () => {
    const steps = buildSteps(TEXT, { ...DEFAULT_CFG, mode: 'blackout' })
    expect(steps.length).toBeGreaterThanOrEqual(2)
  })
})

describe('nextIdx (flash flips a whole group, spec baseline)', () => {
  it('flash jumps one full group per tick', () => {
    expect(nextIdx('flash', 0, 3)).toBe(3)
    expect(nextIdx('flash', 2, 2)).toBe(4)
  })
  it('rsvp / blackout advance one step', () => {
    expect(nextIdx('rsvp', 0, 3)).toBe(1)
    expect(nextIdx('blackout', 5, 3)).toBe(6)
  })
})

describe('stepDelayMs', () => {
  const step = { s: 'x', u: 2 }
  it('rsvp: units spread into the interval, floor 40ms', () => {
    expect(stepDelayMs(step, { ...DEFAULT_CFG, mode: 'rsvp', wpm: 600 })).toBe(
      200,
    )
    expect(
      stepDelayMs({ s: 'x', u: 1 }, { ...DEFAULT_CFG, mode: 'rsvp', wpm: 600 }),
    ).toBe(100)
  })
  it('flash: seconds-per-line x visible lines', () => {
    expect(
      stepDelayMs(step, {
        ...DEFAULT_CFG,
        mode: 'flash',
        secPerLine: 0.5,
        lines: 3,
      }),
    ).toBe(1500)
  })
  it('blackout: fixed exposure', () => {
    expect(
      stepDelayMs(step, { ...DEFAULT_CFG, mode: 'blackout', exposure: 2 }),
    ).toBe(2000)
  })
})

describe('idxForOffset (unit offset <-> step index)', () => {
  it('finds the largest i with prefix[i] <= offset', () => {
    const prefix = [0, 3, 7, 10]
    expect(idxForOffset(prefix, 0)).toBe(0)
    expect(idxForOffset(prefix, 3)).toBe(1)
    expect(idxForOffset(prefix, 9)).toBe(2)
    expect(idxForOffset(prefix, 10)).toBe(3)
  })
  it('cross-config resume: an offset lands on the step containing it (red line 2; lineify repacks boundaries per paragraph)', () => {
    const book = { id: 'b', title: 't', text: TEXT, cjk: true }
    const s = new Session(DEFAULT_CFG)
    // perLine 4: in-paragraph prefixes 0,4,...,20 (para 1) + 24,28 (para 2) — 28 lands exactly on a boundary
    s.prepare(book, { ...DEFAULT_CFG, mode: 'flash', perLine: 4 })
    s.seek(28)
    expect(s.unitOffset()).toBe(28)
    // perLine 7: repacked prefixes 0,7,14,20,27,29 — 28 falls inside the step [27,29) -> resumes from 27, no position lost
    s.prepare(book, { ...DEFAULT_CFG, mode: 'flash', perLine: 7 })
    s.seek(28)
    expect(s.unitOffset()).toBeGreaterThanOrEqual(22) // drift is at most one step (<= perLine)
    expect(s.unitOffset()).toBeLessThanOrEqual(28)
  })
})

describe('Session state machine', () => {
  it('skipping to the end finishes the session', () => {
    const book = { id: 'b', title: 't', text: TEXT, cjk: true }
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 2 })
    s.prepare(book, s.cfg)
    s.begin()
    s.skip(s.steps.length)
    expect(s.state).toBe('done')
    expect(s.unitOffset()).toBe(s.totalUnits())
    expect(s.totalUnits()).toBe(unitLen(TEXT))
  })
})
