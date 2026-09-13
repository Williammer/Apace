import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'
import { applyTheme, loadTheme, watchSystem } from './lib/theme'
import { applyFont, loadFont } from './lib/fonts'
import './index.css'

// 渲染前先落主题与字体令牌，避免首屏白闪/错字体（默认 study · 跟随系统 · 楷体）
applyTheme(loadTheme())
applyFont(loadFont())
watchSystem(() => applyTheme(loadTheme()))

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
