import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, screen } from 'storybook/test'
import { Hint } from '../components/Hint'

const meta: Meta<typeof Hint> = {
  title: 'Overlays/Hint',
  component: Hint,
  parameters: {
    docs: {
      description: {
        component:
          '行级 ⓘ：悬停或键盘聚焦弹出说明浮层。真实用法是缀在配置行标签后——故事里给了上下文文本以免 ⓘ 裸悬。',
      },
    },
  },
}
export default meta

export const Basic: StoryObj<typeof Hint> = {
  args: {
    text: '速度即每分钟闪过的字数（英文书按词计）。新手建议 300–450。',
  },
  render: (args) => (
    <div style={{ maxWidth: 420, display: 'grid', gap: 14, fontSize: 13 }}>
      <p style={{ color: 'var(--muted)', margin: 0 }}>
        悬停 ⓘ 查看说明（键盘 Tab 聚焦同样弹出）：
      </p>
      <div className="vc-steprow">
        <span>
          速度（字/分钟）
          <Hint {...args} />
        </span>
      </div>
    </div>
  ),
}

export const LongText: StoryObj<typeof Hint> = {
  args: {
    text: '舞台整体的垂直位置：正值上移、负值下移（6px 步进）。逐词快闪与行组闪视共用同一个值，一起变化。',
  },
  render: (args) => (
    <div style={{ maxWidth: 420, display: 'grid', gap: 14, fontSize: 13 }}>
      <div className="vc-steprow">
        <span>
          垂直偏移（px·正上负下）
          <Hint {...args} />
        </span>
      </div>
      <div className="vc-steprow">
        <span>
          每行间隔（秒）
          <Hint text="像用卡片遮着读：每段停留 = 每行间隔 × 该段行数。" />
        </span>
      </div>
    </div>
  ),
}

export const Playground: StoryObj<typeof Hint> = {
  play: async () => {
    await userEvent.tab()
    // must match the Hint rendered below — the tip span carries the same text;
    // waitFor retries through the 120ms opacity fade-in
    const tip = await screen.findByText(/逐词引导的推进速度/)
    await waitFor(() => expect(tip).toBeVisible())
    await userEvent.keyboard('{Escape}')
  },
  render: () => (
    <div style={{ maxWidth: 420, display: 'grid', gap: 14, fontSize: 13 }}>
      <p style={{ color: 'var(--muted)', margin: 0 }}>
        本故事自动聚焦 ⓘ 并断言浮层出现（Esc 关闭）。
      </p>
      <div className="vc-steprow">
        <span>
          引导速度（字/分钟）
          <Hint text="逐词引导的推进速度，与段落推进共用同一时钟。" />
        </span>
      </div>
    </div>
  ),
}
