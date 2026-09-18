import { useState, type CSSProperties } from 'react'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { FAMS, resolvedMode, useTheme, type ThemeFam } from '../lib/theme'
import { FONTS, loadFont, setFont } from '../lib/fonts'
import { Button } from './Button'

// Family swatches: light hue / dark paper / dark hue (same source as the app's index.css tokens)
const SWATCH: Record<ThemeFam, { lt: string; dkPaper: string; dkHue: string }> =
  {
    plain: { lt: '#000000', dkPaper: '#000000', dkHue: '#ffffff' },
    obs: { lt: '#6f5a20', dkPaper: '#0d1020', dkHue: '#c9a86a' },
    lab: { lt: '#2a7484', dkPaper: '#101214', dkHue: '#4fa8b8' },
    room: { lt: '#a63b2b', dkPaper: '#0c0b0b', dkHue: '#c24434' },
    lamp: { lt: '#8a6a25', dkPaper: '#141009', dkHue: '#e6c689' },
    warm: { lt: '#4e6e5d', dkPaper: '#171512', dkHue: '#d2a25f' },
  }

// Top bar (app copy, DS-decoupled): brand + tabs + theme quick-flip/picker.
// Router replaced by props: `path` drives the current tab, `onNavigate(to)` receives tab clicks.
// Fully on Base UI: Button (tabs/acts), Dialog (theme picker), ToggleGroup (mode/font/family).
const TABS = [
  { to: '/', label: '训练台' },
  { to: '/read', label: '阅读屋' },
  { to: '/library', label: '书籍库' },
] as const

export function TopBar({
  path = '/',
  onNavigate,
}: {
  path?: string
  onNavigate?: (to: string) => void
}) {
  const [sel, setSel] = useTheme()
  const [font, setFontSel] = useState(loadFont)
  const m = resolvedMode(sel)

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
          <Button
            key={t.to}
            variant="tab"
            active={path === t.to}
            onClick={() => {
              if (path !== t.to) onNavigate?.(t.to)
            }}
          >
            {t.label}
          </Button>
        ))}
      </nav>
      <div className="acts">
        <Button
          variant="quiet"
          active={sel.mode !== 'system'}
          title="明暗速切"
          onClick={() =>
            setSel({ fam: sel.fam, mode: m === 'dark' ? 'light' : 'dark' })
          }
        >
          {m === 'dark' ? '☾ 暗' : '☀ 亮'}
        </Button>
        <BaseDialog.Root>
          <BaseDialog.Trigger
            render={
              // no static aria-expanded here: Base UI merges its live open-state
              // a11y attrs into the render element, and Button forwards them (rest spread)
              <Button variant="quiet">主题</Button>
            }
          />
          <BaseDialog.Portal>
            <BaseDialog.Backdrop className="tp-scrim" />
            <BaseDialog.Popup className="tp-popup">
              {/* tp-box: positioning context for the corner ×; z-index keeps the
                  sheet clickable above the full-coverage dismiss layer that follows */}
              <div className="tp-box">
                <BaseDialog.Close className="tp-x" aria-label="关闭主题面板">
                  ×
                </BaseDialog.Close>
                <div className="tp-sheet">
                  {' '}
                  {/* Base UI Title renders an h2 — the sheet's own heading level */}
                  <BaseDialog.Title>界面主题</BaseDialog.Title>
                  <p className="tp-sub">
                    六族各分亮暗 · 训练记录会记住当次明暗
                  </p>
                  {/* Mode picker as the quiet Button family: aria-pressed toggles —
                      same composition as the SessionStats dimension switcher */}
                  <div className="tp-mode" role="group" aria-label="明暗">
                    {(
                      [
                        ['system', '跟随系统'],
                        ['light', '☀ 亮'],
                        ['dark', '☾ 暗'],
                      ] as const
                    ).map(([m, label]) => (
                      <Button
                        key={m}
                        active={sel.mode === m}
                        onClick={() => setSel({ fam: sel.fam, mode: m })}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                  <p className="tp-sub">正文字体 · 全站生效</p>
                  <ToggleGroup
                    className="tp-fonts"
                    aria-label="正文字体"
                    value={[font]}
                    onValueChange={(v) => {
                      if (v.length) {
                        setFont(v[v.length - 1])
                        setFontSel(v[v.length - 1])
                      }
                    }}
                  >
                    {FONTS.map((f) => (
                      <Toggle
                        key={f.key}
                        value={f.key}
                        style={{ fontFamily: f.stack }}
                      >
                        {f.name}
                      </Toggle>
                    ))}
                  </ToggleGroup>
                  <ToggleGroup
                    className="tp-fams"
                    aria-label="主题族"
                    value={[sel.fam]}
                    onValueChange={(v) => {
                      if (v.length)
                        setSel({
                          fam: v[v.length - 1] as ThemeFam,
                          mode: sel.mode,
                        })
                    }}
                  >
                    {FAMS.map((f) => (
                      <Toggle
                        key={f.key}
                        value={f.key}
                        className="tp-fam"
                        style={
                          {
                            '--sw-hue': SWATCH[f.key].lt,
                            '--sw-paper-d': SWATCH[f.key].dkPaper,
                            '--sw-hue-d': SWATCH[f.key].dkHue,
                          } as CSSProperties
                        }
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
                        <span className="mark" aria-hidden="true">
                          ✓
                        </span>
                      </Toggle>
                    ))}
                  </ToggleGroup>
                </div>
              </div>
              <BaseDialog.Close
                className="tp-dismiss"
                aria-label="关闭主题面板"
                aria-hidden="true"
                tabIndex={-1}
              />
            </BaseDialog.Popup>
          </BaseDialog.Portal>
        </BaseDialog.Root>
      </div>
    </header>
  )
}
