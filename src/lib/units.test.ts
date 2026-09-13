import { describe, expect, it } from 'vitest'
import { blockify, chunkify, cjkRatio, emWidth, mergeThin, lineify, toUnits, unitLen } from './units'
import { buildSteps } from './session'
import { DEFAULT_CFG, type Cfg } from './cfg'

const blk = (patch: Partial<Cfg> = {}): Cfg => ({ ...DEFAULT_CFG, mode: 'blackout', ...patch })
const fls = (patch: Partial<Cfg> = {}): Cfg => ({ ...DEFAULT_CFG, mode: 'flash', ...patch })

describe('emWidth', () => {
  it('CJK 记 1em、其余记 0.5em', () => {
    expect(emWidth('严冬的一天')).toBe(5)
    expect(emWidth('hello world')).toBe(5.5)
  })
})

describe('unit 计数（原型回归锚点，自 app/ 抢救）', () => {
  it('CJK 字=1、全角逗号=0、句点计 1', () => {
    expect(unitLen('你好，世界')).toBe(4)
    expect(unitLen('你好，世界。')).toBe(5)
    expect(unitLen('Hello, world!')).toBe(2)
  })
  it('全角标点不吞并后续汉字（原型回归）', () => {
    expect(unitLen('严寒，回到')).toBe(4)
    expect(toUnits('严寒，回到').map(t => t.s)).toEqual(['严', '寒', '，', '回', '到'])
  })
})

describe('chunkify / blockify / cjkRatio（自 app/ 抢救）', () => {
  it('chunkify 单位总量守恒且不超目标', () => {
    const t = '这是四字句。再接一句英文 mixed english words here。'
    const chunks = chunkify(toUnits(t), 5)
    expect(chunks.reduce((n, c) => n + c.u, 0)).toBe(unitLen(t))
    expect(chunks.every(c => c.u <= 5)).toBe(true)
  })
  it('blockify 超长段按句切约 ≤140 单位，自然段保留', () => {
    const blocks = blockify('这是四字句。'.repeat(40)) // 200 单位
    expect(blocks.length).toBeGreaterThan(1)
    expect(blocks.every(b => unitLen(b) <= 150)).toBe(true)
    expect(blockify('第一段。\n\n第二段。')).toHaveLength(2)
  })
  it('cjkRatio 区分中英文本', () => {
    expect(cjkRatio('中文为主的句子内容')).toBeGreaterThan(0.3)
    expect(cjkRatio('plain english sentence')).toBeLessThan(0.3)
  })
})

describe('mergeThin', () => {
  it('cpl<=0 原样返回（守卫）', () => {
    const bs = ['孤行。', '第二段']
    expect(mergeThin(bs, 0)).toBe(bs)
  })

  it('孤行段与下一段配成一步（\\n\\n 保留段落边界），正常段不动', () => {
    const long = '这是两行往上的长段落'.repeat(4)
    expect(mergeThin(['孤行。', long], 10)).toEqual([`孤行。\n\n${long}`])
    expect(mergeThin([long, '孤行。'], 10)).toEqual([long, '孤行。']) // 末段无下一段可并
  })

  it('连续孤行两两配对，不跨三段', () => {
    expect(mergeThin(['甲。', '乙。', '丙。'], 10)).toEqual(['甲。\n\n乙。', '丙。'])
  })

  it('非孤行前段不吞并', () => {
    const long = '长段落长段落长段落长段落长段落'
    expect(mergeThin([long, '孤行。', long], 10)).toEqual([long, `孤行。\n\n${long}`])
  })
})

describe('buildSteps 涂黑并步', () => {
  it('cpl>0 时孤行与下一段同一步，段落边界保留、单位总量不变', () => {
    const text = '孤行一。\n\n这是一段足够长的正文，会长长长长长长长长长长长长长。\n\n孤行二。'
    const plain = buildSteps(text, blk())
    const merged = buildSteps(text, blk(), 10)
    expect(plain.length).toBe(3)
    expect(merged.length).toBe(2)
    expect(merged[0].s).toBe('孤行一。\n\n这是一段足够长的正文，会长长长长长长长长长长长长长。')
    expect(merged.reduce((a, s) => a + s.u, 0)).toBe(plain.reduce((a, s) => a + s.u, 0))
  })

  it('blockify 切出的超长块也参与并步（先切后并）', () => {
    const spy = blockify('孤行。\n\n' + '超长。'.repeat(60))
    expect(spy.length).toBeGreaterThan(1) // 前提：超长段确被切开
    const merged = buildSteps('孤行。\n\n' + '超长。'.repeat(60), blk(), 10)
    expect(merged.length).toBe(spy.length - 1) // 孤行并入首块，步数减一
  })
})

describe('lineify 行闪视不跨段', () => {
  it('段边界即行边界：任何行不同时含两段内容', () => {
    const text = 'one two three four\n\nfive six seven eight nine ten'
    const lines = lineify(text, 4).map(l => l.s)
    expect(lines.some(l => l.includes('four') && l.includes('five'))).toBe(false)
    expect(lines).toEqual(['one two three four', 'five six seven eight', 'nine ten'])
  })

  it('buildSteps flash 走 lineify（短段独立成行不被吞并）', () => {
    const steps = buildSteps('甲乙丙\n\n丁', fls({ perLine: 16 }))
    expect(steps.map(s => s.s)).toEqual(['甲乙丙', '丁'])
  })
})
