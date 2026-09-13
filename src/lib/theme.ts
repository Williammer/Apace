import { useEffect, useState } from 'react'

// 主题 = 家族 × 明暗。家族是「世界观」（色相+纸感），明暗是一级分类维度（训练记录会带这个维度）。
// 五族来自 v3 原型定稿：study=书房仪器(亮=v2-01 / 暗=墨玉书房 D1)，obs/lab/room/lamp = D2–D5 及其日间对应。
export type ThemeFam = 'study' | 'obs' | 'lab' | 'room' | 'lamp' | 'warm'
export type ThemeMode = 'system' | 'light' | 'dark'
export type Mode = 'light' | 'dark'

export interface ThemeSel {
  fam: ThemeFam
  mode: ThemeMode
}

export const FAMS: ReadonlyArray<{ key: ThemeFam; name: string; sub: string; darkName: string }> = [
  { key: 'warm', name: '暖纸久读', sub: '低眩暖纸，柔和墨字', darkName: '暖夜低蓝' },
  { key: 'study', name: '书房仪器', sub: '纸面与墨绿，衬线仪表', darkName: '墨玉书房' },
  { key: 'obs', name: '黄铜天文台', sub: '黄铜刻度，观测卡', darkName: '子夜天文台' },
  { key: 'lab', name: '日间检验科', sub: '临床青，测定单', darkName: '夜间检验科' },
  { key: 'room', name: '印样间', sub: '暖白与印样红', darkName: '暗房' },
  { key: 'lamp', name: '白日窗边', sub: '奶油纸与琥珀', darkName: '灯下' },
]

const KEY = 'sr:theme'
export const DEFAULT_THEME: ThemeSel = { fam: 'study', mode: 'system' }

export function loadTheme(): ThemeSel {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<ThemeSel>
    const fam = FAMS.find(f => f.key === raw.fam)?.key ?? DEFAULT_THEME.fam
    const mode = raw.mode === 'light' || raw.mode === 'dark' || raw.mode === 'system' ? raw.mode : DEFAULT_THEME.mode
    return { fam, mode }
  } catch {
    return { ...DEFAULT_THEME }
  }
}

export function resolvedMode(sel: ThemeSel): Mode {
  return sel.mode === 'system'
    ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : sel.mode
}

// 主题令牌全部在 CSS（index.css 的 [data-thm][data-mode] 块）；这里只落两个 data 属性
export function applyTheme(sel: ThemeSel): void {
  const m = resolvedMode(sel)
  document.documentElement.dataset.thm = sel.fam
  document.documentElement.dataset.mode = m
  document.documentElement.style.colorScheme = m
}

// 系统明暗变化时，只有跟随系统的选择需要响应
export function watchSystem(fn: () => void): () => void {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', fn)
  return () => mq.removeEventListener('change', fn)
}

// ── 轻量订阅（<T>set，不引状态库） ──
const listeners = new Set<() => void>()

export function setTheme(sel: ThemeSel): void {
  try { localStorage.setItem(KEY, JSON.stringify(sel)) } catch { /* 非关键数据 */ }
  applyTheme(sel)
  listeners.forEach(fn => fn())
}

export function useTheme(): [ThemeSel, (sel: ThemeSel) => void] {
  const [sel, setSel] = useState(loadTheme)
  useEffect(() => {
    const fn = () => setSel(loadTheme())
    listeners.add(fn)
    return () => { listeners.delete(fn) }
  }, [])
  return [sel, setTheme]
}
