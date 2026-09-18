import { describe, expect, it } from 'vitest'
import {
  blockify,
  chunkify,
  cjkRatio,
  emWidth,
  mergeThin,
  lineify,
  paraUnitOffset,
  startOffset,
  toUnits,
  worstPageLines,
  unitLen,
} from './units'
import { buildSteps } from './session'
import { DEFAULT_CFG, type Cfg } from './cfg'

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

describe('emWidth', () => {
  it('counts CJK chars as 1em and everything else as 0.5em', () => {
    expect(emWidth('严冬的一天')).toBe(5)
    expect(emWidth('hello world')).toBe(5.5)
  })
})

describe('unit counting (prototype regression anchors, salvaged from app/)', () => {
  it('CJK char = 1, full-width comma = 0, full stop = 1', () => {
    expect(unitLen('你好，世界')).toBe(4)
    expect(unitLen('你好，世界。')).toBe(5)
    expect(unitLen('Hello, world!')).toBe(2)
  })
  it('full-width punctuation never swallows the following CJK char (prototype regression)', () => {
    expect(unitLen('严寒，回到')).toBe(4)
    expect(toUnits('严寒，回到').map((t) => t.s)).toEqual([
      '严',
      '寒',
      '，',
      '回',
      '到',
    ])
  })
})

describe('chunkify / blockify / cjkRatio (salvaged from app/)', () => {
  it('chunkify conserves total units and never exceeds the target', () => {
    const t = '这是四字句。再接一句英文 mixed english words here。'
    const chunks = chunkify(toUnits(t), 5)
    expect(chunks.reduce((n, c) => n + c.u, 0)).toBe(unitLen(t))
    expect(chunks.every((c) => c.u <= 5)).toBe(true)
  })
  it('blockify splits overlong paragraphs at sentence ends (~<=140 units) and keeps natural paragraphs', () => {
    const blocks = blockify('这是四字句。'.repeat(40)) // 200 units
    expect(blocks.length).toBeGreaterThan(1)
    expect(blocks.every((b) => unitLen(b) <= 150)).toBe(true)
    expect(blockify('第一段。\n\n第二段。')).toHaveLength(2)
  })
  it('cjkRatio separates CJK from latin text', () => {
    expect(cjkRatio('中文为主的句子内容')).toBeGreaterThan(0.3)
    expect(cjkRatio('plain english sentence')).toBeLessThan(0.3)
  })
})

describe('mergeThin', () => {
  it('returns blocks unchanged when cpl <= 0 (guard)', () => {
    const bs = ['孤行。', '第二段']
    expect(mergeThin(bs, 0)).toBe(bs)
  })

  it('pairs a one-line paragraph with the next one into a single step (\\n\\n keeps the boundary); normal blocks untouched', () => {
    const long = '这是两行往上的长段落'.repeat(4)
    expect(mergeThin(['孤行。', long], 10)).toEqual([`孤行。\n\n${long}`])
    expect(mergeThin([long, '孤行。'], 10)).toEqual([long, '孤行。']) // last block has no successor to absorb
  })

  it('pairs consecutive one-liners two by two, never spanning three blocks', () => {
    expect(mergeThin(['甲。', '乙。', '丙。'], 10)).toEqual([
      '甲。\n\n乙。',
      '丙。',
    ])
  })

  it('a non-thin predecessor never absorbs', () => {
    const long = '长段落长段落长段落长段落长段落'
    expect(mergeThin([long, '孤行。', long], 10)).toEqual([
      long,
      `孤行。\n\n${long}`,
    ])
  })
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
    const spy = blockify('孤行。\n\n' + '超长。'.repeat(60))
    expect(spy.length).toBeGreaterThan(1) // precondition: the long paragraph really got split
    const merged = buildSteps('孤行。\n\n' + '超长。'.repeat(60), blk(), 10)
    expect(merged.length).toBe(spy.length - 1) // the one-liner absorbs into the first block: one fewer step
  })
})

describe('lineify never crosses paragraph boundaries in flash mode', () => {
  it('paragraph boundary is a line boundary: no line mixes content from two paragraphs', () => {
    const text = 'one two three four\n\nfive six seven eight nine ten'
    const lines = lineify(text, 4).map((l) => l.s)
    expect(lines.some((l) => l.includes('four') && l.includes('five'))).toBe(
      false,
    )
    expect(lines).toEqual([
      'one two three four',
      'five six seven eight',
      'nine ten',
    ])
  })

  it('buildSteps flash goes through lineify (short paragraphs stay their own line, never swallowed)', () => {
    const steps = buildSteps('甲乙丙\n\n丁', fls({ perLine: 16 }))
    expect(steps.map((s) => s.s)).toEqual(['甲乙丙', '丁'])
  })
})

describe('paraUnitOffset maps TOC anchors (\\n+ paragraph space) to unit offsets', () => {
  // /\n+/ split (Reader's paras model): ['第一章 引言', '速读训练第二段。', '第三章', '继续内容 here.']
  const text = '第一章 引言\n\n速读训练第二段。\n\n第三章\n继续内容 here.'

  it('paragraph 0 starts at zero', () => {
    expect(paraUnitOffset(text, 0)).toBe(0)
  })

  it('offset equals the unit sum of preceding paragraphs (whitespace carries no units)', () => {
    expect(paraUnitOffset(text, 1)).toBe(unitLen('第一章 引言'))
    expect(paraUnitOffset(text, 3)).toBe(
      unitLen('第一章 引言') + unitLen('速读训练第二段。') + unitLen('第三章'),
    )
  })

  it('out-of-range index clamps to total units', () => {
    expect(paraUnitOffset(text, 99)).toBe(unitLen(text))
  })
})

describe('startOffset priority: chapter anchor > saved progress > from start', () => {
  const text = '甲乙\n\n丙丁\n\n戊己'
  const toc = [
    { t: '一', para: 0 },
    { t: '二', para: 2 },
  ]

  it('chapter anchor wins over saved progress', () => {
    expect(startOffset(text, toc, 1, true, 1)).toBe(4) // para 2 -> 甲乙+丙丁 = 4 units
  })

  it('falls back to saved progress, then undefined', () => {
    expect(startOffset(text, toc, null, true, 3)).toBe(3)
    expect(startOffset(text, toc, null, false, 3)).toBeUndefined()
    expect(startOffset(text, undefined, 1, false)).toBeUndefined() // no TOC, no crash
  })
})

describe('worstPageLines takes the max line count across fixed-size step windows', () => {
  it('wraps each step to ceil(units/cpl) lines, thin steps count as one line', () => {
    // cpl 42: 40→1, 85→3 (42×2=84 < 85), 20→1, 42→1
    expect(worstPageLines([40, 85, 20, 42], 42, 10)).toBe(1 + 3 + 1 + 1)
  })

  it('takes the worst window, not the first', () => {
    // window 1: ten thin steps → 10 lines; window 2: two 220-unit steps → ceil(220/42)=6 each = 12
    const units = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 220, 220]
    expect(worstPageLines(units, 42, 10)).toBe(12)
  })

  it('empty and single-window edge cases', () => {
    expect(worstPageLines([], 42, 10)).toBe(1)
    expect(worstPageLines([5], 42, 10)).toBe(1)
  })
})
