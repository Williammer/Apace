import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within, screen } from 'storybook/test'
import { Popover as PopoverComp } from '../components/Popover'
import { Dialog as DialogComp } from '../components/Dialog'
import { Menu as MenuComp } from '../components/Menu'
import { Tooltip as TooltipComp } from '../components/Tooltip'

const meta: Meta = { title: 'Overlays' }
export default meta

export const Popover: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('open and close', async () => {
      await userEvent.click(canvas.getByRole('button', { name: '主题' }))
      // Base UI portals the popup to body — query via screen, not the story canvas
      const popup = await screen.findByText('六族两态，同一套 slot')
      await expect(popup).toBeVisible()
      await userEvent.keyboard('{Escape}')
      await expect(popup).not.toBeVisible()
    })
  },
  render: () => (
    <PopoverComp trigger="主题">
      <b style={{ fontSize: 13 }}>主题族</b>
      <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
        六族两态，同一套 slot
      </p>
    </PopoverComp>
  ),
}

export const Dialog: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('opens with title, closes via button', async () => {
      await userEvent.click(canvas.getByRole('button', { name: '删除书籍' }))
      const dialog = await screen.findByRole('dialog')
      await expect(screen.getByText('删除《apace-test》？')).toBeVisible()
      await waitFor(() =>
        userEvent.click(within(dialog).getByRole('button', { name: '关闭' })),
      )
      await expect(dialog).not.toBeVisible()
    })
  },
  render: () => (
    <DialogComp
      trigger="删除书籍"
      title="删除《apace-test》？"
      description="本地解析数据与全部记录将一并移除，撤销窗口 6 秒。"
    />
  ),
}

function MenuDemo() {
  const [picked, setPicked] = useState('(未选)')
  return (
    <div>
      <MenuComp
        trigger="导出"
        items={['导出为 TXT', '导出摘录', '复制进度']}
        onPick={setPicked}
      />
      <p
        className="mono"
        style={{ marginTop: 10, fontSize: 12, color: 'var(--muted)' }}
      >
        已选择：{picked}
      </p>
    </div>
  )
}

export const Menu: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: '导出' })
    await step('picks an item', async () => {
      await userEvent.click(trigger)
      const item = await screen.findByText('导出为 TXT')
      await waitFor(() => userEvent.click(item))
      await expect(canvas.getByText(/已选择/)).toBeInTheDocument()
    })
  },
  render: () => <MenuDemo />,
}

export const Tooltip: StoryObj = {
  play: async ({ step }) => {
    await step('focus shows tip', async () => {
      await userEvent.tab()
      const tip = await screen.findByText('速度由每行间隔自动换算')
      await expect(tip).toBeVisible()
      await userEvent.keyboard('{Escape}')
    })
  },
  render: () => (
    <div style={{ display: 'grid', gap: 14, justifyItems: 'start' }}>
      <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0 }}>
        悬停或聚焦按钮，浮层出现：
      </p>
      <TooltipComp label="速度由每行间隔自动换算">
        {/* span, not button: Base UI's Trigger already renders a button (nested buttons are invalid HTML) */}
        <span className="vc-go-sm" style={{ display: 'inline-block' }}>
          逐词高亮引导 ⓘ
        </span>
      </TooltipComp>
    </div>
  ),
}
