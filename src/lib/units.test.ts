import { describe, expect, it } from 'vitest'
import { buildSteps } from './session'
import { DEFAULT_CFG, type Cfg } from './cfg'
import { unitLen, lineify } from './units'

// Pure units tests live with the module in @apace/ds (lib/units.test.ts).
// What stays here exercises buildSteps — the app-side step builder that composes
// the DS tokenizers into stage steps.

const blk = (patch: Partial<Cfg> = {}): Cfg => ({
  ...DEFAULT_CFG,
  mode: 'blackout',
  ...patch,
})
const fls = (patch: Partial<Cfg> = {}): Cfg => ({
  ...DEFAULT_CFG,
  mode: 'flash',
  ...patch,
})

describe('buildSteps blackout step merging', () => {
  it('with cpl > 0 a one-liner shares a step with the next paragraph: boundary kept, total units unchanged', () => {
    const text =
      '孤行一。\n\n这是一段足够长的正文，会长长长长长长长长长长长长长。\n\n孤行二。'
    const plain = buildSteps(text, blk())
    const merged = buildSteps(text, blk(), 10)
    expect(plain.length).toBe(3)
    expect(merged.length).toBe(2)
    expect(merged[0].s).toBe(
      '孤行一。\n\n这是一段足够长的正文，会长长长长长长长长长长长长长。',
    )
    expect(merged.reduce((a, s) => a + s.u, 0)).toBe(
      plain.reduce((a, s) => a + s.u, 0),
    )
  })

  it('overlong blocks from blockify also participate (split first, then merge)', () => {
    const spy = buildSteps('孤行。\n\n' + '超长。'.repeat(60), blk())
    expect(spy.length).toBeGreaterThan(1) // precondition: the long paragraph really got split
    const merged = buildSteps('孤行。\n\n' + '超长。'.repeat(60), blk(), 10)
    expect(merged.length).toBe(spy.length - 1) // the one-liner absorbs into the first block: one fewer step
  })
})

describe('buildSteps flash goes through lineify (paragraph boundary survives)', () => {
  it('short paragraphs stay their own line, never swallowed', () => {
    const steps = buildSteps('甲乙丙\n\n丁', fls({ perLine: 16 }))
    expect(steps.map((s) => s.s)).toEqual(['甲乙丙', '丁'])
  })
  it('lineify output feeds flash steps (conservation through buildSteps)', () => {
    const steps = buildSteps('甲乙丙丁\n\n戊己', fls({ perLine: 3 }))
    expect(steps.map((s) => s.s)).toEqual(['甲乙丙', '丁', '戊己'])
    expect(steps.reduce((a, s) => a + s.u, 0)).toBe(unitLen('甲乙丙丁戊己'))
    expect(lineify('甲乙丙丁\n\n戊己', 3)).toHaveLength(3)
  })
})
