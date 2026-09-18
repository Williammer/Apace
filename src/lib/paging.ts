// Reader ‹ › page stepping: a "page" is one reading viewport (viewport height minus the sticky bar).
// Paragraph tops are in layout px (offsetTop); the caller converts visual-space scrollY/innerHeight
// (the app zooms via html zoom, visual = layout x zoom).
export function pageStepIndex(
  tops: number[],
  anchor: number,
  pageH: number,
  dir: 1 | -1,
  readingTop: number,
): number {
  if (tops.length === 0) return 0
  if (dir > 0) {
    // Next page starts at the first paragraph at/below the viewport bottom — a paragraph
    // whose top edge meets the fold is fully unread, so it leads the next page (never skips text)
    const line = readingTop + pageH
    for (let i = 0; i < tops.length; i++) if (tops[i] >= line) return i
    return tops.length - 1
  }
  // Previous page: anchor the first paragraph that starts within one page above the reading top
  const line = readingTop - pageH
  let target = 0
  for (let i = 0; i < tops.length; i++)
    if (tops[i] >= line) {
      target = i
      break
    }
  // A giant paragraph can satisfy the line at/after the anchor — always move at least one back
  return Math.min(target, Math.max(0, anchor - 1))
}
