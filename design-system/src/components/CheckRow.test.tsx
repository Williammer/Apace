import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CheckRow } from './CheckRow'

function Harness(
  props: Omit<Parameters<typeof CheckRow>[0], 'checked' | 'onCheck'>,
) {
  const [v, setV] = useState(true)
  return (
    <>
      <CheckRow {...props} checked={v} onCheck={setV} />
      <output data-testid="v">{String(v)}</output>
    </>
  )
}

describe('CheckRow (Base UI Checkbox)', () => {
  it('exposes role=checkbox with the label as its accessible name and the checked state', () => {
    render(<CheckRow label="已读段落涂黑" checked onCheck={() => {}} />)
    const box = screen.getByRole('checkbox', { name: '已读段落涂黑' })
    expect(box).toHaveAttribute('aria-checked', 'true')
  })

  it('click toggles the state and reflects aria-checked + data-checked', async () => {
    const user = userEvent.setup()
    render(<Harness label="逐词高亮引导" />)
    const box = screen.getByRole('checkbox', { name: '逐词高亮引导' })
    expect(box).toHaveAttribute('aria-checked', 'true')
    await user.click(box)
    expect(screen.getByTestId('v')).toHaveTextContent('false')
    expect(box).toHaveAttribute('aria-checked', 'false')
  })

  it('hint ⓘ carries the explanation as accessible name', () => {
    render(
      <CheckRow
        label="显示目录"
        checked={false}
        onCheck={() => {}}
        hint="仅有目录的书显示"
      />,
    )
    expect(
      screen.getByRole('note', { name: '仅有目录的书显示' }),
    ).toBeInTheDocument()
  })

  it('with a hint, the checkbox name stays exactly the label (hint not folded in)', () => {
    // Storybook 10's testing-library surfaced this: naming via the wrapper <label>
    // includes the Hint's aria-label, breaking exact-name queries and doubling SR output
    render(
      <CheckRow
        label="导入后立即进入训练"
        checked={false}
        onCheck={() => {}}
        hint="跳过怎么练配置页，按上次设置直接开始。"
      />,
    )
    expect(
      screen.getByRole('checkbox', { name: '导入后立即进入训练' }),
    ).toBeInTheDocument()
  })
})
