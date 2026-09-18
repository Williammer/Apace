import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { StarRating } from '../components/StarRating'
import { Hint } from '../components/Hint'

const meta: Meta = { title: 'Feedback' }
export default meta

function StarsDemo() {
  const [v, setV] = useState(0)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
      <StarRating value={v} onValue={setV} />
      <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
        {v} / 5
      </p>
    </div>
  )
}

export const Stars: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('pick four stars', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: '4 星' }))
      await expect(canvas.getByRole('radio', { name: '4 星' })).toHaveAttribute(
        'aria-checked',
        'true',
      )
      await expect(canvas.getByText('4 / 5')).toBeInTheDocument()
    })
  },
  render: () => <StarsDemo />,
}

export const HintStory: StoryObj = {
  name: 'Hint',
  parameters: {
    docs: {
      description: {
        story:
          '行级 ⓘ：hover / 键盘 focus 弹出说明（浮层出现在图标上方，不遮挡鼠标）',
      },
    },
  },
  render: () => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '60px 0 0',
      }}
    >
      <span style={{ fontSize: 13 }}>垂直偏移（px·正上负下）</span>
      <Hint text="舞台整体的垂直位置：正值上移、负值下移（6px 步进）。逐词快闪与行组闪视共用同一个值。" />
    </div>
  ),
}
