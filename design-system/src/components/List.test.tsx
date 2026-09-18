import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { List } from './List'

interface Rec {
  id: string
  text: string
}

const RECS: Rec[] = [
  { id: 'r1', text: '9/17 · 三体 · 逐词快闪 · 360/分' },
  { id: 'r2', text: '9/16 · 球状闪电 · 伴读 · 240/分' },
]

describe('List (record-row family on .vc-mrow)', () => {
  it('renders the headline row and one row per record with muted main text', () => {
    render(
      <List
        headline={<b>全部记录（2）</b>}
        rows={RECS}
        rowKey={(r) => r.id}
        main={(r) => r.text}
      />,
    )
    expect(screen.getByText('全部记录（2）')).toBeInTheDocument()
    const rows = document.querySelectorAll('.vc-mrow')
    expect(rows).toHaveLength(3) // headline + two records
    expect(screen.getByText(RECS[0].text)).toHaveClass('dim')
  })

  it('action slot renders a working per-row control', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(
      <List
        rows={RECS}
        rowKey={(r) => r.id}
        main={(r) => r.text}
        action={(r) => (
          <button type="button" className="del" onClick={() => onDelete(r.id)}>
            ×
          </button>
        )}
      />,
    )
    const first = document.querySelectorAll('.vc-mrow')[0]
    await user.click(within(first as HTMLElement).getByRole('button'))
    expect(onDelete).toHaveBeenCalledWith('r1')
  })

  it('dense compacts the data rows, not the headline', () => {
    render(
      <List
        dense
        headline={<b>全部记录</b>}
        rows={RECS}
        rowKey={(r) => r.id}
        main={(r) => r.text}
      />,
    )
    const rows = document.querySelectorAll('.vc-mrow')
    expect(rows[0]).not.toHaveClass('dense') // headline
    expect(rows[1]).toHaveClass('dense')
    expect(rows[2]).toHaveClass('dense')
  })
})
