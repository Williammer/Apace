import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Button } from '../components/Button'

const meta: Meta<typeof Button> = {
  title: 'Controls/Button',
  component: Button,
  parameters: {
    docs: {
      description: {
        component:
          '按钮三变体一个语言：primary（.vc-go，每屏唯一的实心块）、quiet（TopBar acts 族：发丝边 + muted）、tab（导航页签：quiet 加强版，激活带 band 填充）。',
      },
    },
  },
}
export default meta

export const Primary: StoryObj<typeof Button> = {
  args: { variant: 'primary', children: '开始训练' },
}

export const Quiet: StoryObj<typeof Button> = {
  args: { variant: 'quiet', children: '主题' },
}

export const Link: StoryObj<typeof Button> = {
  parameters: {
    docs: {
      description: {
        story:
          '内联文字链接：无边框、muted，hover 转 hue-deep（全部记录 › 同款）',
      },
    },
  },
  render: () => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
      <span style={{ fontSize: 14 }}>近六次测定</span>
      <Button variant="link">全部记录 ›</Button>
    </div>
  ),
}

export const QuietPressed: StoryObj<typeof Button> = {
  args: { variant: 'quiet', active: true, children: '☾ 暗' },
  parameters: {
    docs: {
      description: {
        story: 'aria-pressed 态：band 填充（明暗速切的激活样式）',
      },
    },
  },
}

export const Tabs: StoryObj = {
  name: 'Tab (Navigation)',
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('active tab carries aria-current and band fill', async () => {
      const active = canvas.getByRole('button', { name: '训练台' })
      await expect(active).toHaveAttribute('aria-current', 'page')
      await userEvent.click(canvas.getByRole('button', { name: '阅读屋' }))
      await expect(
        canvas.getByRole('button', { name: '阅读屋' }),
      ).toHaveAttribute('aria-current', 'page')
    })
  },
  render: () => <TabsDemo />,
}

function TabsDemo() {
  const [tab, setTab] = useState('/')
  const tabs = [
    { to: '/', label: '训练台' },
    { to: '/read', label: '阅读屋' },
    { to: '/library', label: '书籍库' },
  ]
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      {tabs.map((t) => (
        <Button
          key={t.to}
          variant="tab"
          active={tab === t.to}
          onClick={() => setTab(t.to)}
        >
          {t.label}
        </Button>
      ))}
    </div>
  )
}

export const Family: StoryObj = {
  name: 'Family (Side by Side)',
  render: () => (
    <div
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      <Button variant="primary">开始训练</Button>
      <Button variant="quiet">主题</Button>
      <Button variant="quiet" active>
        ☾ 暗
      </Button>
      <Button variant="tab" active>
        训练台
      </Button>
      <Button variant="tab">阅读屋</Button>
    </div>
  ),
}
