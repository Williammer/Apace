import { describe, expect, it } from 'vitest'
import { buildSteps, idxForOffset, nextIdx, stepDelayMs, Session } from './session'
import { DEFAULT_CFG } from './cfg'
import { unitLen } from './units'

const TEXT = '第一段落内容在这里。第二句继续测试一下。\n\nSecond paragraph with several english words for testing chunking.'

describe('buildSteps', () => {
  it('rsvp 按 chunk 打包，单位总量守恒', () => {
    const steps = buildSteps(TEXT, { ...DEFAULT_CFG, mode: 'rsvp', chunk: 3 })
    expect(steps.reduce((n, s) => n + s.u, 0)).toBe(unitLen(TEXT))
  })
  it('flash 行宽 = perLine', () => {
    const steps = buildSteps(TEXT, { ...DEFAULT_CFG, mode: 'flash', perLine: 4 })
    expect(steps.every(s => s.u >= 1 && s.u <= 4)).toBe(true)
  })
  it('blackout 步 = 段', () => {
    const steps = buildSteps(TEXT, { ...DEFAULT_CFG, mode: 'blackout' })
    expect(steps.length).toBeGreaterThanOrEqual(2)
  })
})

describe('nextIdx（行组整组切换，spec 基线）', () => {
  it('flash 一次跳一整组', () => {
    expect(nextIdx('flash', 0, 3)).toBe(3)
    expect(nextIdx('flash', 2, 2)).toBe(4)
  })
  it('rsvp / blackout 每次一步', () => {
    expect(nextIdx('rsvp', 0, 3)).toBe(1)
    expect(nextIdx('blackout', 5, 3)).toBe(6)
  })
})

describe('stepDelayMs', () => {
  const step = { s: 'x', u: 2 }
  it('rsvp：单位数摊入间隔，下限 40ms', () => {
    expect(stepDelayMs(step, { ...DEFAULT_CFG, mode: 'rsvp', wpm: 600 })).toBe(200)
    expect(stepDelayMs({ s: 'x', u: 1 }, { ...DEFAULT_CFG, mode: 'rsvp', wpm: 600 })).toBe(100)
  })
  it('flash：秒/行 × 同屏行数', () => {
    expect(stepDelayMs(step, { ...DEFAULT_CFG, mode: 'flash', secPerLine: 0.5, lines: 3 })).toBe(1500)
  })
  it('blackout：切换间隔', () => {
    expect(stepDelayMs(step, { ...DEFAULT_CFG, mode: 'blackout', exposure: 2 })).toBe(2000)
  })
})

describe('idxForOffset（单位偏移 ↔ step 互转）', () => {
  it('找最大 i 使 prefix[i] <= offset', () => {
    const prefix = [0, 3, 7, 10]
    expect(idxForOffset(prefix, 0)).toBe(0)
    expect(idxForOffset(prefix, 3)).toBe(1)
    expect(idxForOffset(prefix, 9)).toBe(2)
    expect(idxForOffset(prefix, 10)).toBe(3)
  })
  it('跨配置续读：偏移落回包含它的步（红线 2；lineify 行不跨段后边界按段内重排）', () => {
    const book = { id: 'b', title: 't', text: TEXT, cjk: true }
    const s = new Session(DEFAULT_CFG)
    // perLine 4：段内前缀 0,4,...,20（段一）+ 24,28（段二），28 恰为步界
    s.prepare(book, { ...DEFAULT_CFG, mode: 'flash', perLine: 4 })
    s.seek(28)
    expect(s.unitOffset()).toBe(28)
    // perLine 7：段内重排后前缀 0,7,14,20,27,29，28 落在 [27,29) 步内 → 从 27 恢复，不丢位置
    s.prepare(book, { ...DEFAULT_CFG, mode: 'flash', perLine: 7 })
    s.seek(28)
    expect(s.unitOffset()).toBeGreaterThanOrEqual(22) // 误差不超过一步（≤ perLine）
    expect(s.unitOffset()).toBeLessThanOrEqual(28)
  })
})

describe('Session 状态机', () => {
  it('skip 到末尾即完成', () => {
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
