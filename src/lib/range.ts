// Training-range math over the /\n+/ paragraph space (the same split the Reader and
// toc.para anchors live in). A range is paragraph indexes {from, to}, inclusive;
// pages/minutes are always DERIVED estimates (specs/research/training-range-for-apace.md:
// reflowable "pages" drift with layout — anchors are the only stable coordinate).

import { unitLen } from './units'

export interface Range {
  from: number
  to: number
}

// Per-paragraph unit counts + cumulative prefix (cum[i] = units before paragraph i,
// cum[paras.length] = total). One split, reused by every estimate below.
export function paraCum(text: string): { cum: number[]; total: number } {
  const ps = text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const cum = [0]
  for (const p of ps) cum.push(cum[cum.length - 1] + unitLen(p))
  return { cum, total: cum[cum.length - 1] }
}

// End paragraph covering ~units starting at `from`: the last paragraph whose start
// stays below from+units (never returns before from; clamps to the final paragraph)
export function endParaForUnits(
  cum: number[],
  from: number,
  units: number,
): number {
  const target = cum[from] + Math.max(1, units)
  let to = from
  for (let i = from + 1; i < cum.length - 1; i++) {
    if (cum[i] >= target) break
    to = i
  }
  return to
}

// Chapter-end snap: the last paragraph before the next chapter anchor past `from`
// (chapters carry their FIRST paragraph in toc.para); no next chapter -> book end
export function chapterEndPara(
  chapters: { para: number }[],
  from: number,
  paraCount: number,
): number {
  const next = chapters.find((c) => c.para > from)
  return next ? Math.max(from, next.para - 1) : paraCount - 1
}

// Measured reading speed for estimates (skill rule B2: start from the user's own
// measured rate, not a fixed tier): median wpm of this book's recent sessions,
// falling back to null (caller supplies the script-aware constant)
export function bookWpm(
  sessions: { book_id: string; wpm: number }[],
  bookId: string,
): number | null {
  const ws = sessions
    .filter((s) => s.book_id === bookId)
    .map((s) => s.wpm)
    .sort((a, b) => a - b)
  if (!ws.length) return null
  return ws[Math.floor(ws.length / 2)]
}

// Default estimate when no history exists (script-aware industry constants;
// the research literature fixes no CJK chars/min default — Medium's CJK counting
// uses 500 chars/min, close to the comfortable band's top in analysis.ts)
export function defaultWpm(cjk: boolean): number {
  return cjk ? 500 : 265
}

// Smart default range: start where the reader is, end at the chapter end when a
// TOC exists, else ~10 minutes of estimated material
export function defaultRange(
  cum: number[],
  chapters: { para: number }[] | undefined,
  currentPara: number | undefined,
  wpm: number,
): Range {
  const last = cum.length - 2 // cum has length paras+1
  const from = Math.min(Math.max(0, currentPara ?? 0), Math.max(0, last))
  const to = chapters?.length
    ? chapterEndPara(chapters, from, last + 1)
    : endParaForUnits(cum, from, wpm * 10)
  return { from, to }
}

// The range as trainer material: paragraphs joined '\n\n' (paragraph boundaries
// survive; the trainer splits on /\n{2,}/ anyway)
export function rangeParas(text: string, r: Range): string[] {
  return text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(r.from, r.to + 1)
}
