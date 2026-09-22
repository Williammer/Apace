// Grapheme-safe split for display: [...s] (code points) breaks emoji / ZWJ / combining marks into fragments; Segmenter keeps user-perceived chars whole
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function graphemes(s: string): string[] {
  return Array.from(seg.segment(s), (g) => g.segment)
}
