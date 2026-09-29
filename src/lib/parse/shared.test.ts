// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { CJK, squeezeCjkSeams } from './shared'

describe('squeezeCjkSeams', () => {
  it('drops single and multi-space runs between CJK, keeping before[] aligned', () => {
    const r = squeezeCjkSeams('版 权   所 有')
    expect(r.text).toBe('版权所有')
    // every prefix of the input maps onto a kept-char count, non-decreasing
    expect(r.before).toEqual([0, 1, 1, 2, 2, 2, 2, 3, 3, 4])
  })

  it('keeps spaces when either neighbor is not CJK (第 1 章, 字 a)', () => {
    expect(squeezeCjkSeams('第 1 章').text).toBe('第 1 章')
    expect(squeezeCjkSeams('字 a').text).toBe('字 a')
    expect(squeezeCjkSeams('a 字').text).toBe('a 字')
  })

  it('keeps edge spaces (no neighbor on one side)', () => {
    const r = squeezeCjkSeams(' 版 权 ')
    expect(r.text).toBe(' 版权 ')
    // leading/trailing spaces survive: callers' trim owns the ends
  })

  it('remaps [s,e) ranges across a dropped seam', () => {
    // input '版 权': a bold run over '权' is [2,3) in input coords
    const { text, before } = squeezeCjkSeams('版 权')
    expect(text).toBe('版权')
    expect([before[2], before[3]]).toEqual([1, 2]) // -> [1,2) over '权'
    // a run over just the seam space collapses to empty
    expect([before[1], before[2]]).toEqual([1, 1])
  })

  it('CJK class matches unified ideographs, kana and hangul', () => {
    expect(CJK.test('速')).toBe(true)
    expect(CJK.test('あ')).toBe(true)
    expect(CJK.test('한')).toBe(true)
    expect(CJK.test('A')).toBe(false)
    expect(CJK.test('1')).toBe(false)
  })
})
