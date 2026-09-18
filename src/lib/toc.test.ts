import { describe, expect, it } from 'vitest'
import { chapterAt, keepJump, tocTargetIndex } from './toc'

// Chapter-3 jump on a SHORT book: the scroll physically clamps before the chapter
// reaches the 40% midline, so the midline chapter regresses to the old chapter —
// the jump must keep its own highlight for a short protection window instead.

describe('tocTargetIndex (jump target with heading snap-forward)', () => {
  const paras = Array.from({ length: 12 }, (_, i) => `普通段落 ${i} 的内容。`)

  it('keeps the TOC paragraph when no heading text follows', () => {
    expect(tocTargetIndex(paras, 8, '第三章')).toBe(8)
  })

  it('snaps forward onto the heading paragraph within 5 paragraphs', () => {
    const withHeading = [...paras]
    withHeading[9] = '第三章 大江东去'
    expect(tocTargetIndex(withHeading, 8, '第三章 大江东去')).toBe(9)
  })

  it('does not snap beyond the 5-paragraph window (heading 6+ paragraphs later)', () => {
    const withHeading = [...paras]
    withHeading[14] = '第三章 大江东去'
    expect(tocTargetIndex(withHeading, 8, '第三章 大江东去')).toBe(8)
  })

  it('matches through whitespace differences (PDF bookmarks split words)', () => {
    const withHeading = [...paras]
    withHeading[8] = '第 三 章　大 江 东 去'
    expect(tocTargetIndex(withHeading, 8, '第三章 大江东去')).toBe(8)
  })

  it('empty title never snaps', () => {
    const withHeading = [...paras]
    withHeading[9] = '随便什么'
    expect(tocTargetIndex(withHeading, 8, '')).toBe(8)
  })
})

describe('chapterAt (midline chapter from the current paragraph index)', () => {
  const toc = [{ para: 0 }, { para: 10 }, { para: 20 }, { para: 30 }]

  it('maps an index onto the last chapter whose start is at or above it', () => {
    expect(chapterAt(toc, 0)).toBe(0)
    expect(chapterAt(toc, 9)).toBe(0)
    expect(chapterAt(toc, 10)).toBe(1)
    expect(chapterAt(toc, 29)).toBe(2)
    expect(chapterAt(toc, 59)).toBe(3)
  })
})

describe('keepJump (protection window for clamped short-document jumps)', () => {
  it('holds the jumped chapter while the window is open and the midline lags behind', () => {
    const pending = { chapter: 3, until: 1_000 }
    // midline says chapter 2 (scroll clamped); the jump to 3 must win inside the window
    expect(keepJump(2, pending, 900)).toBe(3)
  })

  it('returns the midline chapter once the window has expired', () => {
    const pending = { chapter: 3, until: 1_000 }
    expect(keepJump(2, pending, 1_200)).toBe(2)
  })

  it('returns the midline chapter when it caught up with (or passed) the jump', () => {
    const pending = { chapter: 3, until: 1_000 }
    expect(keepJump(3, pending, 900)).toBe(3)
    // user scrolled onward to a later chapter within the window — their scroll wins
    expect(keepJump(4, pending, 900)).toBe(4)
  })

  it('no pending jump: the midline chapter passes through', () => {
    expect(keepJump(2, null, 900)).toBe(2)
  })
})
