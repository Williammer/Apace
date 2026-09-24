// Body font (an independent dimension parallel to themes): key persisted in localStorage, applied via html[data-font]
// All font stacks use system fonts (except Kaiti: TsangerJinKai 05 ships as a local webfont in fonts/), works offline
export interface AppFont {
  key: string
  name: string
  stack: string
}

export const FONTS: AppFont[] = [
  {
    key: 'kai',
    name: '楷体 · 仓耳今楷',
    stack: '"仓耳今楷05", "Kaiti SC", "STKaiti", "KaiTi"',
  },
  {
    key: 'song',
    name: '宋体',
    stack: '"Noto Serif SC", "Songti SC", "STSong", "SimSun"',
  },
  { key: 'fang', name: '仿宋', stack: '"STFangsong", "FangSong"' },
  {
    key: 'hei',
    name: '黑体 · 系统',
    stack: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei"',
  },
  {
    // English-first reading font, webfont via @fontsource-variable/inter (registers
    // 'Inter Variable', loaded in main.tsx); the CJK sans tail keeps Chinese text
    // off the browser default — Inter has no CJK glyphs
    key: 'inter',
    name: 'Inter · 英文',
    stack:
      '"Inter Variable", "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei"',
  },
]

const KEY = 'sr:font'
const DEFAULT_FONT = 'kai'

export function loadFont(): string {
  const v = localStorage.getItem(KEY)
  return FONTS.some((f) => f.key === v) ? v! : DEFAULT_FONT
}

function applyFont(key: string): void {
  document.documentElement.dataset.font = key
}

export function setFont(key: string): void {
  try {
    localStorage.setItem(KEY, key)
  } catch {
    /* non-critical data */
  }
  applyFont(key)
}
