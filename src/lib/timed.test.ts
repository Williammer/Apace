import { describe, expect, it } from 'vitest'
import { bankTimed } from './timed'
import { unitLen } from './units'

// Seven CJK-only paragraphs (Chinese-numeral names: no latin-word units);
// U(i) is the unit offset at paragraph i's start, computed independently here
const CN_NUM = '〇一二三四五六七八九十'
const P = Array.from(
  { length: 21 },
  (_, i) =>
    `第${CN_NUM[Math.floor(i / 10)]}${CN_NUM[i % 10]}段甲乙丙丁戊己庚。`,
)
const T = P.join('\n\n')
// char offset of paragraph i's start (what the Reader's starts[] carries —
// separators count as characters but zero units)
const C = (i: number) => (P.slice(0, i).join('\n\n') + (i ? '\n\n' : '')).length
// units between two paragraph starts
const W = (a: number, b: number) => unitLen(T.slice(C(a), C(b)))

describe('bankTimed (timed-reading credit: forward-only, high-water)', () => {
  it('banks the forward span between the last position and the new one', () => {
    const r = bankTimed(T, C(0), C(0), C(8))
    expect(r.timed).toBe(W(0, 8))
    expect(r.hi).toBe(C(8))
  })

  it('the audit repro: scroll back, then forward again never re-credits', () => {
    // running: read to 18; scroll back to 4; forward to 20 — only 18→20 is new
    const a = bankTimed(T, C(14), C(14), C(18)) // resumed window from 14
    const b = bankTimed(T, C(18), a.hi, C(4)) // backward: nothing, hi stays
    const c = bankTimed(T, C(4), b.hi, C(20)) // forward again: from max(4, 18)
    expect(a.timed).toBe(W(14, 18))
    expect(b.timed).toBe(0)
    expect(c.timed).toBe(W(18, 20))
  })

  it('full E2E choreography equals the hand-computed 230, not the buggy 472', () => {
    let timed = 0
    let hi = C(0)
    let last = C(0)
    const step = (off: number) => {
      const r = bankTimed(T, last, hi, off)
      timed += r.timed
      hi = r.hi
      last = off
    }
    step(C(8)) // running forward
    // paused move to 14: not banked (no bankTimed call while paused), last moves
    last = C(14)
    step(C(18)) // resume, forward: 14→18
    step(C(4)) // backward: nothing
    step(C(20)) // forward again: 18→20 only
    expect(timed).toBe(W(0, 8) + W(14, 18) + W(18, 20))
    // not the re-billed sum the old per-event delta produced
    expect(timed).toBeLessThan(W(0, 8) + W(14, 18) + W(4, 20))
  })

  it('navigation jumps (hi untouched) credit only the span past the high-water', () => {
    // read to 20, TOC-jump to 40 (nav: not banked), read on to 44
    let hi = C(20)
    let last = C(20)
    last = C(40) // the nav event: no banking, last moves
    const r = bankTimed(T, last, hi, C(44))
    expect(r.timed).toBe(W(40, 44))
  })

  it('paused forward reading is forfeited, not back-billed on resume', () => {
    // running to 18, paused scroll on to 25, resume, read to 30: only 25→30
    const hi = C(18)
    const r = bankTimed(T, C(25), hi, C(30))
    expect(r.timed).toBe(W(25, 30))
  })
})
