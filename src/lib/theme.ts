import { useEffect, useState } from 'react'

// Theme = family x light/dark. Family is the 'world' (hue + paper feel); light/dark is a first-class dimension (sessions record it).
// Families from the v3 prototype round: study/obs/lab/room/lamp (D1–D5); warm added later as the science-based eye-comfort family (listed first).
export type ThemeFam = 'study' | 'obs' | 'lab' | 'room' | 'lamp' | 'warm'
export type ThemeMode = 'system' | 'light' | 'dark'
export type Mode = 'light' | 'dark'

export interface ThemeSel {
  fam: ThemeFam
  mode: ThemeMode
}

export const FAMS: ReadonlyArray<{
  key: ThemeFam
  name: string
  sub: string
  darkName: string
}> = [
  {
    key: 'warm',
    name: '暖纸久读',
    sub: '低眩暖纸，柔和墨字',
    darkName: '暖夜低蓝',
  },
  {
    key: 'study',
    name: '书房仪器',
    sub: '纸面与墨绿，衬线仪表',
    darkName: '墨玉书房',
  },
  {
    key: 'obs',
    name: '黄铜天文台',
    sub: '黄铜刻度，观测卡',
    darkName: '子夜天文台',
  },
  {
    key: 'lab',
    name: '日间检验科',
    sub: '临床青，测定单',
    darkName: '夜间检验科',
  },
  { key: 'room', name: '印样间', sub: '暖白与印样红', darkName: '暗房' },
  { key: 'lamp', name: '白日窗边', sub: '奶油纸与琥珀', darkName: '灯下' },
]

const KEY = 'sr:theme'
export const DEFAULT_THEME: ThemeSel = { fam: 'study', mode: 'system' }

export function loadTheme(): ThemeSel {
  try {
    const raw = JSON.parse(
      localStorage.getItem(KEY) || '{}',
    ) as Partial<ThemeSel>
    const fam = FAMS.find((f) => f.key === raw.fam)?.key ?? DEFAULT_THEME.fam
    const mode =
      raw.mode === 'light' || raw.mode === 'dark' || raw.mode === 'system'
        ? raw.mode
        : DEFAULT_THEME.mode
    return { fam, mode }
  } catch {
    return { ...DEFAULT_THEME }
  }
}

export function resolvedMode(sel: ThemeSel): Mode {
  return sel.mode === 'system'
    ? matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
    : sel.mode
}

// All theme tokens live in CSS (index.css [data-thm][data-mode] blocks); this module only sets two data attributes
export function applyTheme(sel: ThemeSel): void {
  const m = resolvedMode(sel)
  document.documentElement.dataset.thm = sel.fam
  document.documentElement.dataset.mode = m
  document.documentElement.style.colorScheme = m
}

// On system appearance change, only 'follow system' selections need to react
export function watchSystem(fn: () => void): () => void {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', fn)
  return () => mq.removeEventListener('change', fn)
}

// -- Lightweight subscription (typed setter, no state library) --
const listeners = new Set<() => void>()

export function setTheme(sel: ThemeSel): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(sel))
  } catch {
    /* non-critical data */
  }
  applyTheme(sel)
  listeners.forEach((fn) => fn())
}

export function useTheme(): [ThemeSel, (sel: ThemeSel) => void] {
  const [sel, setSel] = useState(loadTheme)
  useEffect(() => {
    const fn = () => setSel(loadTheme())
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  }, [])
  return [sel, setTheme]
}
