// Speed zones and verdicts — Chinese in chars/min (comfortable silent reading 300–500), English in words/min (adult 200–400)
// Copy of the app's lib/analysis.ts zone/judge core (SessionStats dependency; the app keeps its full module)
const BAND_CJK: readonly [number, number] = [300, 500]
const BAND_LAT: readonly [number, number] = [200, 400]

export const bandFor = (cjk: boolean): readonly [number, number] =>
  cjk ? BAND_CJK : BAND_LAT

export type Judge = 'slow' | 'ok' | 'fast'

export function judge(wpm: number, cjk: boolean): Judge {
  const [lo, hi] = bandFor(cjk)
  return wpm < lo ? 'slow' : wpm > hi ? 'fast' : 'ok'
}

export const JUDGE_LABEL: Record<Judge, string> = {
  slow: '↓ 偏慢',
  ok: '在区间',
  fast: '↑ 偏快',
}
