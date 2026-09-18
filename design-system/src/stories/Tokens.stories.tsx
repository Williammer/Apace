import type { Meta, StoryObj } from '@storybook/react-vite'

const meta: Meta = { title: 'Tokens' }
export default meta

const VARS: [string, string][] = [
  ['paper', '页面底'],
  ['paper-2', '卡片面'],
  ['ink', '正文'],
  ['muted', '次级'],
  ['hair', '细线'],
  ['hair-2', '控件边'],
  ['hue', '仪器强调'],
  ['hue-band', '强调带'],
  ['hue-deep', '强调文'],
  ['btn-bg', '按钮面'],
  ['btn-ink', '按钮文'],
  ['err', '错误'],
]

function Swatches() {
  const cs = getComputedStyle(document.documentElement)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      {VARS.map(([name, label]) => (
        <div
          key={name}
          style={{
            width: 128,
            border: '1px solid var(--hair-2)',
            borderRadius: 4,
            overflow: 'hidden',
          }}
        >
          <div style={{ height: 56, background: `var(--${name})` }} />
          <div
            className="mono"
            style={{ fontSize: 11, padding: '6px 8px', color: 'var(--muted)' }}
          >
            --{name}
            <br />
            {label} · {cs.getPropertyValue(`--${name}`).trim() || '·'}
          </div>
        </div>
      ))}
    </div>
  )
}

export const Palette: StoryObj = {
  render: () => (
    <div>
      <p style={{ marginBottom: 12, color: 'var(--muted)' }}>
        用右上角工具栏切换 主题族 × 明暗（六族两态，同一套 slot 名）。
      </p>
      <Swatches />
    </div>
  ),
}

export const Typography: StoryObj = {
  render: () => (
    <div style={{ maxWidth: 560, display: 'grid', gap: 16 }}>
      <div>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: 'var(--muted)',
            letterSpacing: '0.12em',
          }}
        >
          LABEL · 11px mono 0.12em
        </div>
        <div
          style={{ fontFamily: 'var(--sans)', fontSize: 15, lineHeight: 1.75 }}
        >
          正文 15px/1.75 —— 速读训练需要专注的眼睛与稳定的节奏。
        </div>
      </div>
      <div>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: 'var(--muted)',
            letterSpacing: '0.12em',
          }}
        >
          READING BODY · serif
        </div>
        <div
          style={{ fontFamily: 'var(--serif)', fontSize: 17, lineHeight: 2.1 }}
        >
          阅读正文 17px/2.1 —— 把「一目十行」练成本领。
        </div>
      </div>
      <div>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: 'var(--muted)',
            letterSpacing: '0.12em',
          }}
        >
          NUMERIC · tabular
        </div>
        <div className="mono" style={{ fontSize: 15 }}>
          350 字/分钟 · 1,187 mutants · 89.2 分
        </div>
      </div>
      <button className="vc-go">开始训练</button>
    </div>
  ),
}
