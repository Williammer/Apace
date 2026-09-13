import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'
import { applyTheme, loadTheme, watchSystem } from './lib/theme'
import { applyFont, loadFont } from './lib/fonts'
import './index.css'

// Apply theme and font tokens before render to avoid a first-paint flash / wrong font (default: study · follow system · Kaiti)
applyTheme(loadTheme())
applyFont(loadFont())
watchSystem(() => applyTheme(loadTheme()))

createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} />,
)
