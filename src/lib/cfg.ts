// 'read' 只作为会话记录/伴读的 mode 出现，不进训练配置（modes.ts 标 daily）
export type Mode = 'rsvp' | 'flash' | 'blackout' | 'read'

export interface Cfg {
  mode: Mode
  wpm: number          // RSVP 单位/分钟（字或词）
  chunk: number        // RSVP 每次闪视的单位数
  perLine: number      // 行闪视：每行单位数
  lines: number        // 行闪视：同时显示行数
  secPerLine: number   // 行闪视：秒/行
  exposure: number     // 涂黑：切换间隔秒数
  font: number         // 舞台字号 px（RSVP / 行闪视）
  fontBlk: number      // 涂黑：正文段字号 px（阅读态排版，独立于舞台字）
  lift: number         // 行闪视：垂直偏移 px（正值上移，6 的倍数，0=居中）
}

// 默认 350：中文默读约 300–500 字/分，新手首个 session 不糊成一团（critique 2026-08-18）
export const DEFAULT_CFG: Cfg = {
  mode: 'rsvp', wpm: 350, chunk: 1, perLine: 16, lines: 3, secPerLine: 1, exposure: 3, font: 56, fontBlk: 18, lift: 0,
}

// 训练配置是设备本地偏好，不入同步面（wayfinder 数据模型定稿）
const KEY = 'sr:cfg'

export function loadCfg(): Cfg {
  try {
    return { ...DEFAULT_CFG, ...JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Cfg> }
  } catch {
    return { ...DEFAULT_CFG }
  }
}

export function saveCfg(cfg: Cfg): void {
  try { localStorage.setItem(KEY, JSON.stringify(cfg)) } catch { /* 存不下就随它，配置非关键数据 */ }
}
