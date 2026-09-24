import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'
import { applyTheme, loadTheme, watchSystem } from './lib/theme'
import { applyFont, loadFont } from './lib/fonts'
import './index.css'
// DS component styles load after the app sheet: the design system is the SoT for its components
import '@apace/ds/src/components.css'
// Inter webfont (Fontsource variable build): registers 'Inter Variable', font-display swap.
// The woff2 only downloads when the reader actually selects the Inter font option —
// font matching is lazy per-family, so the other font options never pay for it
import '@fontsource-variable/inter'

// Apply theme and font tokens before render to avoid a first-paint flash / wrong font (default: warm · follow system · Kaiti)
applyTheme(loadTheme())
applyFont(loadFont())
watchSystem(() => applyTheme(loadTheme()))

createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} />,
)
