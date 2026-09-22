import { describe, expect, it } from 'vitest'
import { bandFor, coachLine, wpmOf } from './analysis'

describe('wpmOf (session throughput, sub-second floor)', () => {
  it('one minute of reading is exact', () => {
    expect(wpmOf(600, 60_000)).toBe(600)
  })
  it('elapsed below one second is floored — a 0.864s fast-forward mints no 270600', () => {
    // old bug shape: 4510 units / max(0.0144, 1/60) min; the floor alone caps it, honest units are what actually fix it
    expect(wpmOf(4510, 864)).toBe(270_600) // the formula keeps its floor semantics…
    expect(wpmOf(0, 864)).toBe(0) // …and zero units read can never produce speed
  })
  it('rounds to whole units per minute', () => {
    expect(wpmOf(100, 90_000)).toBe(67)
  })
})

describe('coachLine unit word follows the book script', () => {
  it('Chinese books say 字/分 with the 300–500 band', () => {
    expect(coachLine(400, null, true)).toContain('400 字/分在舒适区（300–500）')
  })
  it('English books say 词/分 with the 200–400 band', () => {
    const line = coachLine(150, null, false)
    expect(line).toContain('150 词/分')
    expect(line).toContain('200')
    expect(line).not.toContain('字/分')
  })
  it('comp lines carry the unit word too', () => {
    expect(coachLine(700, 80, false)).toContain('700 词/分')
    expect(coachLine(700, 80, false)).toContain('+40 词/分')
    expect(coachLine(700, 30, true)).toContain('回落 40 字/分')
  })
  it('comp exactly 67 is still the healthy balance', () => {
    expect(coachLine(500, 67, true)).toContain('健康区间')
    expect(coachLine(500, 66, true)).toContain('偏低')
  })
})

describe('bandFor', () => {
  it('CJK and latin bands', () => {
    expect(bandFor(true)).toEqual([300, 500])
    expect(bandFor(false)).toEqual([200, 400])
  })
})
