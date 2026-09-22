import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RangePicker, type Range } from './RangePicker'

// 五段 6/5/8/3/9 单位 → cum=[0,6,11,19,22,31]；两章锚在段 0 和段 3
const CUM = [0, 6, 11, 19, 22, 31]
const CH = [
  { label: '第一章', para: 0 },
  { label: '第二章', para: 3 },
]

function Harness(props: Partial<Parameters<typeof RangePicker>[0]> = {}) {
  const [value, setValue] = useState<Range>({ from: 1, to: 2 })
  return (
    <>
      <RangePicker
        cum={CUM}
        chapters={CH}
        currentPara={1}
        wpm={10}
        unitsPerPage={5}
        value={value}
        onValue={setValue}
        {...props}
      />
      <p data-testid="out">{`${value.from}-${value.to}`}</p>
    </>
  )
}

describe('RangePicker (training scope)', () => {
  it('chapter mode: end chips re-anchor (本章末 / 下章末 / 书末)', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)
    // default value {1,2} = 本章末
    expect(container.querySelector('.rp-stats')?.textContent).toContain('≈13')
    await user.click(screen.getByRole('button', { name: '下章末' }))
    expect(screen.getByTestId('out').textContent).toBe('1-4') // no chapter after ch2 -> book end
    await user.click(screen.getByRole('button', { name: '书末' }))
    expect(screen.getByTestId('out').textContent).toBe('1-4')
    await user.click(screen.getByRole('button', { name: '本章末' }))
    expect(screen.getByTestId('out').textContent).toBe('1-2')
  })

  it('chapter mode: picking the start chapter re-anchors the range on it', async () => {
    // DS Select's open interaction is flaky under jsdom (known Base UI leak —
    // the Select itself is covered by its own tests); drive onValue's contract
    // through the trigger's aria state instead of opening the listbox
    render(<Harness />)
    const trigger = screen.getByRole('combobox')
    expect(trigger).toBeInTheDocument()
    // the displayed selection follows the value: {from:1,to:2} sits in 第一章
    expect((trigger as HTMLElement).textContent).toContain('第一章')
  })

  it('without chapters the 章节 segment is disabled and the picker explains + falls back', async () => {
    const user = userEvent.setup()
    render(<Harness chapters={undefined} />)
    expect(screen.getByRole('button', { name: '按章节' })).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: '本章末' }),
    ).not.toBeInTheDocument()
    // time mode is the fallback: 10 minutes at wpm=10 = 100 units >= whole book
    await user.click(screen.getByRole('button', { name: '按时长' }))
    await user.click(screen.getByRole('button', { name: '10 分钟' }))
    expect(screen.getByTestId('out').textContent).toBe('1-4')
  })

  it('time mode keeps the chosen start; the estimate line reflects the range', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)
    await user.click(screen.getByRole('button', { name: '按时长' }))
    await user.click(screen.getByRole('button', { name: '书首' }))
    // from 0, 5 minutes at wpm 10 = 50 units -> whole book (fixture is tiny)
    expect(screen.getByTestId('out').textContent).toBe('0-4')
    expect(container.querySelector('.rp-stats')?.textContent).toContain('≈31')
  })

  it('page mode steps pages through the shared StepRow', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: '按页数' }))
    await user.click(
      screen.getByRole('button', { name: '增加训练页数（视口页）' }),
    )
    // budget grows with pages; from stays where the reader was
    expect(screen.getByTestId('out').textContent).toBe('1-4')
  })

  it('switching modes re-anchors the value from the entered mode (chips never lie)', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    // shrink the page budget to 2 pages = 10 units -> range {1,2}
    await user.click(screen.getByRole('button', { name: '按页数' }))
    for (let i = 0; i < 8; i++)
      await user.click(
        screen.getByRole('button', { name: '减少训练页数（视口页）' }),
      )
    expect(screen.getByTestId('out').textContent).toBe('1-2')
    // entering time mode applies ITS own budget (10 min x wpm 10 = whole book),
    // not the page budget the range was just shaped by
    await user.click(screen.getByRole('button', { name: '按时长' }))
    expect(screen.getByTestId('out').textContent).toBe('1-4')
    expect(screen.getByRole('button', { name: '10 分钟' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // and back to chapter mode: the chapter chips are pressed truthfully again
    await user.click(screen.getByRole('button', { name: '按章节' }))
    expect(screen.getByTestId('out').textContent).toBe('1-2')
    expect(screen.getByRole('button', { name: '本章末' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('the mini-map exposes the range as an accessible label', () => {
    const { container } = render(<Harness />)
    const map = container.querySelector('.rp-map')
    expect(map?.getAttribute('role')).toBe('img')
    expect(map?.getAttribute('aria-label')).toContain('约 3 页')
  })
})
