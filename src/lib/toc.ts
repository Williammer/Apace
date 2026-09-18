// TOC jump math, extracted from the Reader route so the clamped-short-document
// behavior is unit-testable (the scroll engine itself only proves out in a browser).

/**
 * Resolve the paragraph a TOC entry should scroll to.
 * PDF bookmarks anchor at PAGE starts — the heading can sit a few paragraphs in,
 * so snap forward onto it when its normalized text shows up within the window.
 */
export function tocTargetIndex(
  paras: string[],
  para: number,
  title: string,
): number {
  const key = title.replace(/\s+/g, '').slice(0, 6)
  let target = para
  if (key) {
    for (let i = para; i < Math.min(para + 5, paras.length); i++) {
      if (paras[i]?.replace(/\s+/g, '').includes(key)) {
        target = i
        break
      }
    }
  }
  return target
}

/** Chapter index for a paragraph index: the last chapter whose start is at or before it. */
export function chapterAt(toc: { para: number }[], idx: number): number {
  let c = 0
  for (let i = 0; i < toc.length; i++) if (toc[i].para <= idx) c = i
  return c
}

/**
 * Merge a midline-derived chapter with an in-flight TOC jump.
 * On short documents the scroll physically clamps before the target chapter
 * reaches the 40% midline, so the midline would keep reporting the OLD chapter —
 * the click looked dead. Inside the window the jump wins unless the midline has
 * already caught up with (or passed) it, i.e. the user scrolled onward.
 */
export function keepJump(
  midline: number,
  pending: { chapter: number; until: number } | null,
  now: number,
): number {
  if (!pending || now >= pending.until) return midline
  if (midline >= pending.chapter) return midline
  return pending.chapter
}
