// 正文字体（与主题平行的独立维度）：key 存 localStorage，应用 = html[data-font]
// 字体栈全部走系统字（楷体例外：仓耳今楷05 走 app/fonts 本地 webfont），离线即用
export interface AppFont { key: string; name: string; stack: string }

export const FONTS: AppFont[] = [
  { key: 'kai', name: '楷体 · 仓耳今楷', stack: '"仓耳今楷05", "Kaiti SC", "STKaiti", "KaiTi"' },
  { key: 'song', name: '宋体', stack: '"Noto Serif SC", "Songti SC", "STSong", "SimSun"' },
  { key: 'fang', name: '仿宋', stack: '"STFangsong", "FangSong"' },
  { key: 'hei', name: '黑体 · 系统', stack: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei"' },
]

const KEY = 'sr:font'
export const DEFAULT_FONT = 'kai'

export function loadFont(): string {
  const v = localStorage.getItem(KEY)
  return FONTS.some(f => f.key === v) ? v! : DEFAULT_FONT
}

export function applyFont(key: string): void {
  document.documentElement.dataset.font = key
}

export function setFont(key: string): void {
  try { localStorage.setItem(KEY, key) } catch { /* 非关键数据 */ }
  applyFont(key)
}
