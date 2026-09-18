import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UndoToast } from './UndoToast'

describe('UndoToast', () => {
  it('is a status announcement carrying the note', () => {
    render(<UndoToast note="已删除一条记录" onUndo={() => {}} />)
    expect(screen.getByRole('status')).toHaveTextContent('已删除一条记录')
  })

  it('undo button fires the callback', async () => {
    const user = userEvent.setup()
    const onUndo = vi.fn()
    render(
      <UndoToast
        note="已清空 3 条训练记录（共 2 项，将全部撤销）"
        onUndo={onUndo}
      />,
    )
    await user.click(screen.getByRole('button', { name: '撤销' }))
    expect(onUndo).toHaveBeenCalledTimes(1)
  })
})
