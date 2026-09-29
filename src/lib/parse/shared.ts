// Shared parsing contracts: both format parsers (pdf.ts / epub.ts) and the
// import layer build on these. Format-specific guts stay in their own files.

export type TocEntry = { t: string; off: number }

// Image the importer pulled out of the source file (blobs land in book_assets)
export interface ParseAsset {
  id: string
  type: string
  data: Blob
}

// Per-image cap: skip larger art so one bloated source can't eat the profile
export const IMG_MAX = 4 * 1024 * 1024

// Same ranges as the Reader keyword scan: a space between two CJK chars came
// from source formatting (pretty-printed XHTML, letterspaced PDF typesetting),
// not from the book's content
export const CJK = /[⺀-鿿豈-﫿぀-ヿ가-힯]/

// >= 2 anchors is the shared bar for "this counts as a TOC" (fewer reads as noise)
export function tocOrNone<T>(out: T[]): T[] | undefined {
  return out.length >= 2 ? out : undefined
}

// Remove space runs whose immediate neighbors are both CJK, and report — for
// every input prefix length — how many chars survive (before[i] = kept chars in
// s[0..i), non-decreasing). Callers that recorded [start,end) ranges against
// the input remap them as [before[s], before[e]] so marks stay exact.
export function squeezeCjkSeams(s: string): { text: string; before: number[] } {
  const keep = new Array<boolean>(s.length).fill(true)
  let i = 0
  while (i < s.length) {
    if (s[i] !== ' ') {
      i++
      continue
    }
    let j = i
    while (j < s.length && s[j] === ' ') j++
    if (i > 0 && j < s.length && CJK.test(s[i - 1]) && CJK.test(s[j]))
      for (let k = i; k < j; k++) keep[k] = false
    i = j
  }
  const before: number[] = [0]
  let text = ''
  for (let k = 0; k < s.length; k++) {
    if (keep[k]) text += s[k]
    before.push(text.length)
  }
  return { text, before }
}
