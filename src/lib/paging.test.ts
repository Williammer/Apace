import { describe, expect, it } from 'vitest'
import { pageStepIndex } from './paging'

// Reader ‹ › page stepping: one reading viewport per click.
// tops = paragraph offsetTop in layout px (non-decreasing); readingTop = reading-area
// top edge in layout px; pageH = one reading page in layout px.
describe('pageStepIndex', () => {
  // Uniform paragraphs: 100px each, page = 500px -> 5 paragraphs per page
  const tops = Array.from({ length: 20 }, (_, i) => i * 100)

  it('forward anchors the first paragraph below the viewport bottom', () => {
    // Reading top at 0: viewport bottom at 500; first para starting beyond = index 5 (top 500)
    expect(pageStepIndex(tops, 0, 500, 1, 0)).toBe(5)
  })

  it('forward from mid-page uses the reading top, not the anchor paragraph', () => {
    // Reading top at 350 (anchor 3 partially visible): bottom at 850 -> first top > 850 = index 9
    expect(pageStepIndex(tops, 3, 500, 1, 350)).toBe(9)
  })

  it('forward clamps to the last paragraph', () => {
    expect(pageStepIndex(tops, 19, 500, 1, 1850)).toBe(19)
  })

  it('forward never skips a paragraph that starts inside the viewport', () => {
    // The target paragraph is the first at/beyond the fold; everything before it stays readable above
    const i = pageStepIndex(tops, 0, 500, 1, 0)
    expect(tops[i]).toBeGreaterThanOrEqual(0 + 500)
    expect(tops[i - 1]).toBeLessThan(0 + 500)
  })

  it('backward anchors the first paragraph within one page above the reading top', () => {
    // Reading top at 1200: line at 700 -> first top >= 700 = index 7
    expect(pageStepIndex(tops, 12, 500, -1, 1200)).toBe(7)
  })

  it('backward from the first page clamps to index 0', () => {
    expect(pageStepIndex(tops, 2, 500, -1, 150)).toBe(0)
  })

  it('backward always moves at least one paragraph (giant-paragraph guard)', () => {
    // One giant paragraph (top 0) spanning several pages, then normal ones
    const giant = [0, 4000, 4100, 4200]
    // Reading top inside the giant paragraph, anchor = 1 (first top below reading top)
    // Backward line = 3800 - 500 = 3300 -> first top >= 3300 is 0 (the giant) == anchor zone,
    // guard forces at least anchor - 1 = 0
    expect(pageStepIndex(giant, 1, 500, -1, 3800)).toBe(0)
  })

  it('handles an empty paragraph list', () => {
    expect(pageStepIndex([], 0, 500, 1, 0)).toBe(0)
    expect(pageStepIndex([], 0, 500, -1, 0)).toBe(0)
  })
})
