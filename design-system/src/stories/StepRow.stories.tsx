import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { StepRow } from '../components/StepRow'

const meta: Meta<typeof StepRow> = {
  title: 'Controls/StepRow',
  component: StepRow,
}
export default meta

const Demo = (args: Parameters<typeof StepRow>[0]) => {
  const [v, setV] = useState(args.value)
  return (
    <div style={{ maxWidth: 480, display: 'grid', gap: 12 }}>
      <StepRow {...args} value={v} onSet={setV} />
    </div>
  )
}

export const Basic: StoryObj<typeof StepRow> = {
  render: (args) => <Demo {...args} />,
  args: { label: '速度（字/分钟）', min: 50, max: 9000, step: 10, value: 350 },
}

export const WithHint: StoryObj<typeof StepRow> = {
  render: (args) => <Demo {...args} />,
  args: {
    label: '垂直偏移（px·正上负下）',
    min: -600,
    max: 600,
    step: 6,
    value: 0,
    hint: '舞台整体的垂直位置：正值上移、负值下移（6px 步进）。',
  },
}

export const DecimalStep: StoryObj<typeof StepRow> = {
  render: (args) => <Demo {...args} />,
  args: { label: '切换间隔（秒）', min: 0.5, max: 60, step: 0.1, value: 3 },
}
