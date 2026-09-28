import { describe, expect, it, vi, afterEach } from 'vitest'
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
  it('blackout: per-line stay — display lines × secPerLineBlk', () => {
    // cpl unknown (0) degrades to a single line
    expect(
      stepDelayMs(step, { ...DEFAULT_CFG, mode: 'blackout', secPerLineBlk: 2 }),
    ).toBe(2000)
    // 90 chars at 42 per line wrap to 3 display lines
    expect(
      stepDelayMs(
        { s: '一'.repeat(90), u: 90 },
        { ...DEFAULT_CFG, mode: 'blackout', secPerLineBlk: 0.5 },
        42,
      ),
    ).toBe(1500)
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

describe('consumed units: the record is what was actually read, not the whole book', () => {
  const BOOK = { id: 'b', title: 't', text: TEXT, cjk: true }
  afterEach(() => vi.useRealTimers())

  it('rsvp ticks consume one chunk each (600 wpm, chunk 1 = 100ms/unit)', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 1, wpm: 600 })
    s.prepare(BOOK, s.cfg)
    s.begin()
    vi.advanceTimersByTime(500)
    expect(s.consumed).toBe(5)
  })

  it('starting mid-book (seek) consumes only the tail that ticked — the audit repro: whole-book credit must not happen', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 1, wpm: 600 })
    s.prepare(BOOK, s.cfg)
    const para1 = unitLen('第一段落内容在这里。第二句继续测试一下。')
    s.seek(para1) // start at paragraph 2
    s.begin()
    vi.advanceTimersByTime(10_000) // runs to the end and finishes
    expect(s.state).toBe('done')
    expect(s.consumed).toBe(unitLen(TEXT) - para1)
  })

  it('flash skips are navigation: a skip-to-the-end run consumes almost nothing (no more 270600 wpm records)', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 1, wpm: 600 })
    s.prepare(BOOK, s.cfg)
    s.begin()
    vi.advanceTimersByTime(200) // read 2 units
    s.skip(s.steps.length) // fast-forward to the end
    expect(s.state).toBe('done')
    expect(s.consumed).toBe(2)
  })

  it('blackout manual forward advance counts as reading; backward never does', () => {
    const s = new Session({ ...DEFAULT_CFG, mode: 'blackout' })
    s.prepare(BOOK, s.cfg)
    s.skip(1) // manual › : one paragraph read off the arrow
    expect(s.consumed).toBe(s.steps[0].u)
    s.skip(1) // second › advances from a nonzero index: the credit is the step delta, not a sum
    expect(s.consumed).toBe(s.steps[0].u + s.steps[1].u)
    const after = s.consumed
    s.skip(-1)
    expect(s.consumed).toBe(after)
  })

  it('arrow re-crossing never double-credits (back-then-forward, key-hold mash)', () => {
    const s = new Session({ ...DEFAULT_CFG, mode: 'blackout' })
    s.prepare(
      {
        id: 'b4',
        title: 't',
        text: '甲段落。\n\n乙段落。\n\n丙段落。\n\n丁段落。',
        cjk: true,
      },
      s.cfg,
    )
    expect(s.steps).toHaveLength(4)
    const u1 = s.prefix[1]
    s.skip(1)
    expect(s.consumed).toBe(u1)
    s.skip(-1)
    s.skip(1) // re-advance over the credited range: nothing new
    expect(s.consumed).toBe(u1)
    s.skip(-1)
    for (let i = 0; i < 5; i++) s.skip(1) // key-hold mash through the end: each range once, ending step included
    expect(s.consumed).toBe(s.totalUnits())
  })

  it('skip on empty steps is a harmless no-op', () => {
    const s = new Session(DEFAULT_CFG)
    s.prepare(null, s.cfg)
    s.skip(1)
    expect(s.state).toBe('idle')
  })

  it('reconfig mid-run keeps consumed units (pause-panel font/size changes must not zero the record)', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 1, wpm: 600 })
    s.prepare(BOOK, s.cfg)
    s.begin()
    vi.advanceTimersByTime(300)
    s.pause()
    s.reconfig({ ...s.cfg, wpm: 900 })
    expect(s.consumed).toBe(3)
  })

  it('prepare resets consumed for a fresh run', () => {
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp' })
    s.prepare(BOOK, s.cfg)
    s.consumed = 99
    s.prepare(BOOK, s.cfg)
    expect(s.consumed).toBe(0)
  })

  it('resume continues the step countdown instead of restarting it (the guide must land on the same flip)', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 1, wpm: 600 }) // 100ms steps
    s.prepare(BOOK, s.cfg)
    s.begin()
    vi.advanceTimersByTime(40) // 40ms into the first step
    s.pause()
    vi.advanceTimersByTime(5000) // paused: nothing fires, stepElapsed frozen at 40
    expect(s.consumed).toBe(0)
    s.resume()
    vi.advanceTimersByTime(59)
    expect(s.consumed).toBe(0) // not yet — only 59 of the remaining 60ms
    vi.advanceTimersByTime(1)
    expect(s.consumed).toBe(1) // fired exactly at the remaining time, not a fresh 100ms
  })
})

describe('finish idempotence (double-record race: re-subscription sees state done)', () => {
  const BOOK = { id: 'b', title: 't', text: TEXT, cjk: true }

  it('finish() emits exactly once no matter how many times it fires', () => {
    const s = new Session(DEFAULT_CFG)
    s.prepare(BOOK, s.cfg)
    s.begin()
    let emits = -1 // subscribe invokes the callback immediately; that call is not a finish emit
    s.subscribe(() => emits++)
    s.finish()
    s.finish()
    expect(emits).toBe(1)
  })

  it('skip after done is a no-op (no state change, no emit, no idx movement)', () => {
    const s = new Session(DEFAULT_CFG)
    s.prepare(BOOK, s.cfg)
    s.begin()
    let emits = -1 // immediate subscribe call, not a finish emit
    s.subscribe(() => emits++)
    s.finish()
    const before = s.idx
    s.skip(-5) // backward: without the done guard this would rewind idx and emit
    expect(s.idx).toBe(before)
    expect(s.state).toBe('done')
    expect(emits).toBe(1)
  })
})

describe('elapsed: wall-clock banking on every exit path', () => {
  const BOOK = { id: 'b', title: 't', text: TEXT, cjk: true }
  afterEach(() => vi.useRealTimers())

  it('manual advance banks its wall time — a skip-driven session is not a 0ms record', () => {
    // the audit repro: 136 units finished with duration_ms 0 and wpm 8160 (the
    // sub-second floor) because skip() reset `last` without banking the delta
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'blackout' })
    s.prepare(
      {
        id: 'bm',
        title: 't',
        text: '甲段落。\n\n乙段落。\n\n丙段落。\n\n丁段落。',
        cjk: true,
      },
      s.cfg,
      0,
    )
    s.begin()
    vi.advanceTimersByTime(1200) // tick 1 banks 1000ms
    s.skip(1) // manual advance mid-run: banks the 200ms since the tick
    vi.advanceTimersByTime(800)
    s.skip(s.steps.length) // skip to the end -> finish closes the window
    expect(s.state).toBe('done')
    expect(s.elapsed).toBeGreaterThanOrEqual(2000)
  })

  it('finish() closes a still-running window (no tick, no skip — direct finish)', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'rsvp', chunk: 1, wpm: 600 })
    s.prepare(BOOK, s.cfg)
    s.begin()
    vi.advanceTimersByTime(500)
    s.finish()
    expect(s.state).toBe('done')
    expect(s.elapsed).toBeGreaterThanOrEqual(500)
  })

  it('paused skips stay outside the clock: resume and a later finish bank only the running spans', () => {
    vi.useFakeTimers()
    const s = new Session({ ...DEFAULT_CFG, mode: 'blackout' })
    s.prepare(
      {
        id: 'bm',
        title: 't',
        text: '甲段落。\n\n乙段落。\n\n丙段落。\n\n丁段落。',
        cjk: true,
      },
      s.cfg,
      0,
    )
    s.begin()
    vi.advanceTimersByTime(400)
    s.pause()
    vi.advanceTimersByTime(5000) // paused wall time never counts
    s.resume()
    vi.advanceTimersByTime(600)
    s.finish()
    expect(s.elapsed).toBeGreaterThanOrEqual(1000)
    expect(s.elapsed).toBeLessThan(4000)
  })
})
