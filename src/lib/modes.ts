import type { Mode } from './cfg'

export const MODES: Record<
  Mode,
  { name: string; desc: string; hint: string; daily?: true }
> = {
  rsvp: {
    name: '逐词快闪',
    desc: '文字定在一点闪现，眼睛不动',
    hint: '速度即每分钟闪过的字数（英文书按词计）。新手建议 300–450，中文默读约 300–500；600 以上需要练习适应。',
  },
  flash: {
    name: '行组闪视',
    desc: '几行一组，整组一起翻页',
    hint: '速度是每行停留秒数 × 同屏行数 = 翻一页的时间。先放慢看清，再逐步提速。',
  },
  blackout: {
    name: '整段涂黑',
    desc: '读过的段落变暗，当前段高亮',
    hint: '像用卡片遮着读：每段停留 = 每行间隔 × 该段行数，到点自动推进到下一段；也可以点两侧箭头手动翻。',
  },
  read: {
    name: '伴读',
    desc: '衬线正文自在读，可计时、可测验',
    hint: '无压力的日常阅读：随时计时结算速度，读后做词句回忆测验。',
    daily: true,
  },
}

// The training config page lists trainable modes only (read is a record dimension, not a trainable mode)
export const TRAIN_MODES = ['rsvp', 'flash', 'blackout'] as const

export const STATE_LABEL = {
  idle: '就绪',
  running: '训练中',
  paused: '已暂停',
  done: '已完成',
} as const

export const unitWord = (b: { cjk: boolean } | null | undefined) =>
  b && !b.cjk ? '词' : '字'

export function fmtTime(ms: number): string {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
