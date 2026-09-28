import { deltaUnits } from './units'

// Timed-reading credit accounting (the Reader's scroll settlement).
//
// Semantics, pinned by the E2E choreography (2026-09-28):
// - only forward movement banks units, and never past the high-water mark:
//   scrolling back and forward again must not re-credit the crossed range
//   (the audit repro: 472 units banked where 230 were read)
// - `last` is the previous scroll position (updated even while paused), `hi`
//   is the highest offset already credited in this timing window. Paused or
//   navigated movement leaves hi untouched, so a later forward scroll starts
//   from max(last, hi): paused reading is forfeited, never double-billed.
export function bankTimed(
  text: string,
  last: number,
  hi: number,
  off: number,
): { timed: number; hi: number } {
  if (off <= hi) return { timed: 0, hi }
  const from = Math.max(last, hi)
  return { timed: deltaUnits(text, from, off), hi: off }
}
