import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import {
  FAMS,
  resolvedMode,
  useTheme,
  type ThemeFam,
  type ThemeMode,
} from '../lib/theme'
import { FONTS, loadFont, setFont } from '../lib/fonts'

// Family swatches: light hue / dark paper / dark hue (same source as the index.css tokens, used only by the picker)
const SWATCH: Record<ThemeFam, { lt: string; dkPaper: string; dkHue: string }> =
  {
    study: { lt: '#1d5c50', dkPaper: '#191613', dkHue: '#c8502e' },
    obs: { lt: '#6f5a20', dkPaper: '#0d1020', dkHue: '#c9a86a' },
    lab: { lt: '#2a7484', dkPaper: '#101214', dkHue: '#4fa8b8' },
    room: { lt: '#a63b2b', dkPaper: '#0c0b0b', dkHue: '#c24434' },
    lamp: { lt: '#8a6a25', dkPaper: '#141009', dkHue: '#e6c689' },
    warm: { lt: '#4e6e5d', dkPaper: '#171512', dkHue: '#d2a25f' },
  }

const TABS = [
  { to: '/', label: '训练台' },
  { to: '/read', label: '阅读屋' },
  { to: '/library', label: '书籍库' },
] as const

// Top bar (v3 layout): brand + tabs + theme quick-flip/picker
export function TopBar() {
  const navigate = useNavigate()
  const path = useRouterState({ select: (s) => s.location.pathname })
  const [sel, setSel] = useTheme()
  const [open, setOpen] = useState(false)
  const [font, setFontSel] = useState(loadFont)
  const m = resolvedMode(sel)
  const dlgRef = useRef<HTMLDialogElement>(null)

  function quickFlip() {
    setSel({ fam: sel.fam, mode: m === 'dark' ? 'light' : 'dark' })
  }
  function setMode(mode: ThemeMode) {
    setSel({ fam: sel.fam, mode })
  }

  // Native <dialog>: top layer + focus trap + Esc for free; 'close' (incl. Esc) syncs state back
  useEffect(() => {
    const d = dlgRef.current
    if (!d) return
    if (open && !d.open) d.showModal()
    else if (!open && d.open) d.close()
  }, [open])

  return (
    <header className="vc-top">
      <div className="brand">
        <svg className="mark" viewBox="11.5 8.5 41 47" aria-hidden="true">
          <path
            d="M15 52 L32 12 L49 52"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 38 H32"
            fill="none"
            stroke="var(--hue)"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
        pace
      </div>
      <nav className="toptabs" aria-label="页面">
        {TABS.map((t) => (
          <button
            type="button"
            key={t.to}
            aria-current={path === t.to ? 'page' : undefined}
            onClick={() => {
              if (path !== t.to) void navigate({ to: t.to })
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="acts">
        <button
          type="button"
          aria-pressed={sel.mode !== 'system'}
          title="明暗速切"
          onClick={quickFlip}
        >
          {m === 'dark' ? '☾ 暗' : '☀ 亮'}
        </button>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          主题
        </button>
      </div>
      {open && (
        <dialog
          ref={dlgRef}
          className="tp-scrim"
          aria-label="界面主题"
          onClose={() => setOpen(false)}
        >
          {/* Click-outside dismiss as a real (transparent) button: keyboard users get Esc natively, screen readers get a labeled close affordance. Placed AFTER the sheet so showModal()'s initial focus lands inside the sheet, not on the invisible button */}
          <div className="tp-sheet">
            {' '}
            <h3>界面主题</h3>
            <p className="tp-sub">五族各分亮暗 · 训练记录会记住当次明暗</p>
            <div className="tp-seg" role="group" aria-label="明暗">
              <button
                type="button"
                className={sel.mode === 'system' ? 'on' : ''}
                aria-pressed={sel.mode === 'system'}
                onClick={() => setMode('system')}
              >
                跟随系统
              </button>
              <button
                type="button"
                className={sel.mode === 'light' ? 'on' : ''}
                aria-pressed={sel.mode === 'light'}
                onClick={() => setMode('light')}
              >
                ☀ 亮
              </button>
              <button
                type="button"
                className={sel.mode === 'dark' ? 'on' : ''}
                aria-pressed={sel.mode === 'dark'}
                onClick={() => setMode('dark')}
              >
                ☾ 暗
              </button>
            </div>
            <p className="tp-sub">正文字体 · 全站生效</p>
            <div className="tp-fonts" role="group" aria-label="正文字体">
              {FONTS.map((f) => (
                <button
                  type="button"
                  key={f.key}
                  className={font === f.key ? 'on' : ''}
                  aria-pressed={font === f.key}
                  style={{ fontFamily: f.stack }}
                  onClick={() => {
                    setFont(f.key)
                    setFontSel(f.key)
                  }}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <ul className="tp-fams" aria-label="主题族">
              {FAMS.map((f) => (
                <li key={f.key}>
                  <button
                    type="button"
                    className={`tp-fam${sel.fam === f.key ? ' on' : ''}`}
                    aria-pressed={sel.fam === f.key}
                    style={
                      {
                        '--sw-hue': SWATCH[f.key].lt,
                        '--sw-paper-d': SWATCH[f.key].dkPaper,
                        '--sw-hue-d': SWATCH[f.key].dkHue,
                      } as CSSProperties
                    }
                    onClick={() => setSel({ fam: f.key, mode: sel.mode })}
                  >
                    <span className="nm">
                      <b>{f.name}</b>
                      <span>
                        {f.sub} · 夜：{f.darkName}
                      </span>
                    </span>
                    <span className="sw" aria-hidden="true">
                      <i />
                      <i className="dk" />
                    </span>
                    <span className="mark">{sel.fam === f.key ? '✓' : ''}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="tp-close"
              onClick={() => setOpen(false)}
            >
              收起
            </button>
          </div>
          <button
            type="button"
            className="tp-dismiss"
            aria-label="关闭主题面板"
            onClick={() => setOpen(false)}
          />
        </dialog>
      )}
    </header>
  )
}
