import { describe, expect, it } from 'vitest'
import {
  bookWpm,
  chapterEndPara,
  defaultRange,
  defaultWpm,
  endParaForUnits,
  paraCum,
  rangeParas,
} from './range'

// 五段，单位数分别为 6/5/8/3/9（CJK 字符计数，无标点）→ cum = [0,6,11,19,22,31]
const TEXT = [
  '一二三四五六',
  '七八九十一',
  '十二三四五六七八',
  '九十一',
  '二十一二三四五六七',
].join('\n\n')

describe('range math (paragraph-anchor space)', () => {
  it('paraCum builds the cumulative unit prefix and total', () => {
    expect(paraCum(TEXT)).toEqual({ cum: [0, 6, 11, 19, 22, 31], total: 31 })
  })

  it('endParaForUnits covers the budget without crossing a start beyond it', () => {
    const { cum } = paraCum(TEXT)
    expect(endParaForUnits(cum, 0, 6)).toBe(0) // exactly para 0
    expect(endParaForUnits(cum, 1, 10)).toBe(2) // paras 1-2 = 13 units >= 10
    expect(endParaForUnits(cum, 1, 1)).toBe(1) // budget never returns before from
    expect(endParaForUnits(cum, 2, 999)).toBe(4) // clamps to the final paragraph
  })

  it('chapterEndPara snaps to the paragraph before the next chapter anchor', () => {
    const chapters = [{ para: 0 }, { para: 3 }]
    expect(chapterEndPara(chapters, 0, 5)).toBe(2) // 本章末 before ch2
    expect(chapterEndPara(chapters, 3, 5)).toBe(4) // last chapter -> book end
  })

  it('bookWpm takes this book median; defaultWpm is script-aware', () => {
    const ss = [
      { book_id: 'a', wpm: 300 },
      { book_id: 'a', wpm: 700 },
      { book_id: 'a', wpm: 500 },
      { book_id: 'b', wpm: 900 },
    ]
    expect(bookWpm(ss, 'a')).toBe(500)
    expect(bookWpm(ss, 'zzz')).toBeNull()
    expect(defaultWpm(true)).toBe(500)
    expect(defaultWpm(false)).toBe(265)
  })

  it('defaultRange starts where the reader is and ends at the chapter end (or ~10 min)', () => {
    const { cum } = paraCum(TEXT)
    const chapters = [{ para: 0 }, { para: 3 }]
    expect(defaultRange(cum, chapters, 1, 500)).toEqual({ from: 1, to: 2 })
    // no TOC: ~10 minutes of estimated material from the reader's position
    expect(defaultRange(cum, undefined, 1, 1)).toEqual({ from: 1, to: 2 })
    // no position yet: from the top, chapter snap
    expect(defaultRange(cum, chapters, undefined, 500)).toEqual({
      from: 0,
      to: 2,
    })
  })

  it('rangeParas slices the paragraph list inclusive', () => {
    expect(rangeParas(TEXT, { from: 1, to: 2 })).toEqual([
      '七八九十一',
      '十二三四五六七八',
    ])
  })
})
