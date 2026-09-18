import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within, screen } from 'storybook/test'
import { Select as SelectComp } from '../components/Select'
import { Slider as SliderComp } from '../components/Slider'
import { ModeCard, ModeCardGroup } from '../components/ModeCard'
import { CheckRow } from '../components/CheckRow'
import { StepRow } from '../components/StepRow'
import { Button } from '../components/Button'
import { Segmented } from '../components/Segmented'

const meta: Meta = { title: 'Controls' }
export default meta

const MODES = [
  { key: 'rsvp', title: '逐词快闪', desc: '文字定在一点闪现，眼睛不动' },
  { key: 'flash', title: '行组闪视', desc: '几行一组，整组一起翻页' },
  { key: 'blackout', title: '整段涂黑', desc: '读过的段落变暗，当前段高亮' },
]

function SelectDemo() {
  const [v, setV] = useState('从头开始')
  return (
    <SelectComp
      ariaLabel="开始位置"
      value={v}
      onValue={setV}
      options={['从头开始', '第一章 测试（0%）', '第二章 继续（48%）']}
    />
  )
}

export const Select: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('choose an option', async () => {
      await userEvent.click(canvas.getByRole('combobox', { name: '开始位置' }))
      const opt = await screen.findByText('第二章 继续（48%）')
      await waitFor(() => userEvent.click(opt))
      await expect(
        canvas.getByRole('combobox', { name: '开始位置' }),
      ).toHaveTextContent('第二章 继续（48%）')
    })
  },
  render: () => <SelectDemo />,
}

function SliderDemo() {
  const [v, setV] = useState(18)
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <SliderComp ariaLabel="字号" value={v} onValue={setV} min={10} max={58} />
      <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
        字号 {v}px
      </p>
    </div>
  )
}

export const Slider: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('keyboard bump', async () => {
      const slider = canvas.getByRole('slider', { name: '字号' })
      await userEvent.tab()
      await expect(slider).toHaveFocus()
      await userEvent.keyboard('{ArrowRight}')
      await expect(slider).toHaveAttribute('aria-valuenow', '19')
    })
  },
  render: () => <SliderDemo />,
}

function ModeCardsDemo() {
  const [mode, setMode] = useState(MODES[0].key)
  return (
    <div style={{ maxWidth: 420 }}>
      <ModeCardGroup value={mode} onValue={setMode}>
        {MODES.map((m) => (
          <ModeCard key={m.key} title={m.title} desc={m.desc} value={m.key} />
        ))}
      </ModeCardGroup>
    </div>
  )
}

export const ModeCards: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('select a mode', async () => {
      const flash = canvas.getByRole('button', { name: /行组闪视/ })
      await expect(flash).toHaveAttribute('aria-pressed', 'false')
      await userEvent.click(flash)
      await expect(flash).toHaveAttribute('aria-pressed', 'true')
    })
  },
  render: () => <ModeCardsDemo />,
}

function ControlsComboDemo() {
  const [dim, setDim] = useState(true)
  const [wpm, setWpm] = useState(350)
  return (
    <div style={{ maxWidth: 480, display: 'grid', gap: 12 }}>
      <CheckRow label="已读段落涂黑" checked={dim} onCheck={setDim} />
      <StepRow
        label="速度（字/分钟）"
        min={50}
        max={9000}
        step={10}
        value={wpm}
        onSet={setWpm}
        hint="速度即每分钟闪过的字数（英文书按词计）。新手建议 300–450。"
      />
      <Button variant="primary" onClick={() => setWpm(350)}>
        重置
      </Button>
    </div>
  )
}

export const ControlsCombo: StoryObj = {
  name: 'Check & Step combo',
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('check row toggles', async () => {
      const box = canvas.getByRole('checkbox', { name: '已读段落涂黑' })
      await expect(box).toBeChecked()
      await userEvent.click(box)
      await expect(box).not.toBeChecked()
    })
    await step('stepper bumps', async () => {
      const before = (
        canvas.getByRole('textbox', {
          name: '速度（字/分钟）',
        }) as HTMLInputElement
      ).value
      await userEvent.click(
        canvas.getByRole('button', { name: '增加速度（字/分钟）' }),
      )
      const after = (
        canvas.getByRole('textbox', {
          name: '速度（字/分钟）',
        }) as HTMLInputElement
      ).value
      await expect(Number(after)).toBeGreaterThan(Number(before))
    })
    await step('hint opens on focus', async () => {
      // Hint ⓘ is a focusable span with role=note. Synthetic pointer events can't
      // engage CSS :hover (only real hit-testing does), so this drives the keyboard
      // path — the same .ds-tip reveal rule (.ds-hint-ic:focus-visible .ds-tip).
      const ic = canvas.getByRole('note', { name: /速度即每分钟/ })
      for (let i = 0; i < 6 && document.activeElement !== ic; i++)
        await userEvent.tab()
      const tip = await screen.findByText(/新手建议 300–450/)
      // waitFor retries: the tip fades in over 120ms (opacity transition)
      await waitFor(() => expect(tip).toBeVisible())
    })
  },
  render: () => <ControlsComboDemo />,
}

function SegmentedDemo() {
  const [v, setV] = useState('wpm')
  return (
    <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
      <Segmented
        ariaLabel="趋势维度"
        value={v}
        onValue={setV}
        options={[
          { value: 'wpm', label: '速度' },
          { value: 'comp', label: '理解率' },
          { value: 'sec', label: '用时' },
        ]}
      />
      <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
        当前维度：{v}
      </p>
    </div>
  )
}

export const SegmentedControl: StoryObj = {
  name: 'Segmented',
  parameters: {
    docs: {
      description: {
        story:
          '单选按钮组（速度/理解率/用时 同款）：一段边框分段，band 填充选中项',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: '速度' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  },
  render: () => <SegmentedDemo />,
}

export const CheckRowStory: StoryObj = {
  name: 'CheckRow',
  parameters: {
    docs: { description: { story: '复选行：18px 自绘方框 + 标签 + 可选 ⓘ' } },
  },
  render: () => (
    <div style={{ display: 'grid', gap: 10, width: 320 }}>
      <CheckRowDemo />
    </div>
  ),
}

function CheckRowDemo() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <>
      <CheckRow
        label="逐词高亮引导"
        checked={a}
        onCheck={setA}
        hint="当前段的词在切换间隔内匀速点亮；暂停时冻结。"
      />
      <CheckRow label="已读段落涂黑" checked={b} onCheck={setB} />
    </>
  )
}

function StepRowDemo() {
  const [v, setV] = useState(350)
  return (
    <StepRow
      label="速度（字/分钟）"
      min={50}
      max={9000}
      step={10}
      value={v}
      onSet={setV}
      hint="新手建议 300–450，中文默读约 300–500。"
    />
  )
}

export const StepRowStory: StoryObj = {
  name: 'StepRow',
  parameters: {
    docs: { description: { story: '步进器行：标签+ⓘ 在左，[− 值 +] 在右' } },
  },
  render: () => (
    <div style={{ width: 360 }}>
      <StepRowDemo />
    </div>
  ),
}
