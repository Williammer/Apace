// 速度区间与判定 —— 中文按字/分（默读舒适区 300–500），英文按词/分（成人 200–400）
export const BAND_CJK: readonly [number, number] = [300, 500]
export const BAND_LAT: readonly [number, number] = [200, 400]

export const bandFor = (cjk: boolean): readonly [number, number] => (cjk ? BAND_CJK : BAND_LAT)

export type Judge = 'slow' | 'ok' | 'fast'

export function judge(wpm: number, cjk: boolean): Judge {
  const [lo, hi] = bandFor(cjk)
  return wpm < lo ? 'slow' : wpm > hi ? 'fast' : 'ok'
}

export const JUDGE_LABEL: Record<Judge, string> = { slow: '↓ 偏慢', ok: '在区间', fast: '↑ 偏快' }

// 规则模板教练（v2-01 定稿：正式版由 AI 依历史生成，这里给诚实的规则句）
export function coachLine(wpm: number, comp: number | null, cjk: boolean): string {
  const [lo, hi] = bandFor(cjk)
  const j = judge(wpm, cjk)
  if (comp == null) {
    return j === 'slow'
      ? `${wpm} 字/分低于舒适区下限（${lo}）——试试伴读计时校准一下基准速度。`
      : j === 'fast'
        ? `${wpm} 字/分超出舒适区上限（${hi}）——高速下先做一次理解测验，确认没有变成扫视。`
        : `${wpm} 字/分在舒适区（${lo}–${hi}）内——稳定后可尝试 +40 提速。`
  }
  if (comp >= 67) return `${wpm} 字/分、理解率 ${comp}%——速度与理解的平衡在健康区间，下次可尝试 +40 字/分。`
  return `理解率 ${comp}% 偏低——建议回落 40 字/分，先保住理解再提速。`
}
