import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Popover } from './Popover'
import { Dialog } from './Dialog'
import { Menu } from './Menu'
import { Tooltip } from './Tooltip'
import { Hint } from './Hint'

describe('Popover (Base UI Popover)', () => {
  it('opens portal content on click and closes on Escape', async () => {
    const user = userEvent.setup()
    render(<Popover trigger="主题">六族两态</Popover>)
    await user.click(screen.getByRole('button', { name: '主题' }))
    expect(screen.getByText('六族两态')).toBeVisible()
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByText('六族两态')).not.toBeInTheDocument(),
    )
  })
})

describe('Dialog (Base UI Dialog)', () => {
  it('opens a labelled dialog and closes via its button', async () => {
    const user = userEvent.setup()
    render(
      <Dialog trigger="删除" title="删除《apace》？" description="不可撤销">
        正文
      </Dialog>,
    )
    await user.click(screen.getByRole('button', { name: '删除' }))
    const dlg = await screen.findByRole('dialog')
    expect(within(dlg).getByText('删除《apace》？')).toBeVisible()
    await user.click(within(dlg).getByRole('button', { name: '关闭' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })
})

describe('Menu (Base UI Menu)', () => {
  it('lists items and reports the pick', async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    render(
      <Menu trigger="导出" items={['导出 TXT', '导出摘录']} onPick={onPick} />,
    )
    await user.click(screen.getByRole('button', { name: '导出' }))
    const item = await screen.findByRole('menuitem', { name: '导出 TXT' })
    await user.click(item)
    expect(onPick).toHaveBeenCalledWith('导出 TXT')
  })
})

describe('Tooltip / Hint (Base UI Tooltip)', () => {
  it('Tooltip: focus shows the label in a portal popup', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label="速度由间隔换算">
        <button type="button">引导 ⓘ</button>
      </Tooltip>,
    )
    await user.hover(screen.getAllByRole('button', { name: '引导 ⓘ' })[0])
    // Base UI tooltips open with a short group delay — wait for it
    await waitFor(
      () => expect(screen.getByText('速度由间隔换算')).toBeVisible(),
      { timeout: 2000 },
    )
  })

  it('Hint: pure-CSS tooltip — focusable note with the tip anchored above', () => {
    // jsdom cannot compute :hover, so this asserts the structure the CSS opens on
    // hover/focus (zoom-proof: no portal, no floating-ui anchor math)
    const { container } = render(<Hint text="新手建议 300–450" />)
    const trigger = screen.getByRole('note', { name: '新手建议 300–450' })
    expect(trigger).toHaveAttribute('tabindex', '0')
    const tip = container.querySelector('.ds-tip')
    expect(tip).toHaveTextContent('新手建议 300–450')
  })
})
