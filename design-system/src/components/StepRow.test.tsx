import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StepRow } from './StepRow'
import { Button } from './Button'

function Harness(props: Parameters<typeof StepRow>[0]) {
  const [v, setV] = useState(props.value)
  return (
    <>
      <StepRow {...props} value={v} onSet={setV} />
      <output data-testid="v">{v}</output>
    </>
  )
}

describe('StepRow (Base UI NumberField)', () => {
  it('renders label, an editable value, and +/- buttons with aria labels', () => {
    render(
      <StepRow
        label="速度"
        min={50}
        max={9000}
        step={10}
        value={350}
        onSet={() => {}}
      />,
    )
    expect(screen.getByRole('textbox', { name: '速度' })).toHaveValue('350')
    expect(screen.getByRole('button', { name: '减少速度' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '增加速度' })).toBeInTheDocument()
  })

  it('bumps by step in both directions', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        label="速度"
        min={50}
        max={9000}
        step={10}
        value={350}
        onSet={() => {}}
      />,
    )
    await user.click(screen.getByRole('button', { name: '增加速度' }))
    expect(screen.getByTestId('v')).toHaveTextContent('360')
    await user.click(screen.getByRole('button', { name: '减少速度' }))
    await user.click(screen.getByRole('button', { name: '减少速度' }))
    expect(screen.getByTestId('v')).toHaveTextContent('340')
  })

  it('clamps typed input into [min, max] on commit without emitting intermediate out-of-range values', async () => {
    const user = userEvent.setup()
    const seen: number[] = []
    function SpyHarness() {
      const [v, setV] = useState(350)
      return (
        <>
          <StepRow
            label="速度"
            min={50}
            max={9000}
            step={10}
            value={v}
            onSet={(next) => {
              seen.push(next)
              setV(next)
            }}
          />
          <output data-testid="v">{v}</output>
        </>
      )
    }
    render(<SpyHarness />)
    const input = screen.getByRole('textbox', { name: '速度' })
    await user.clear(input)
    await user.type(input, '99999')
    await user.tab() // commit on blur
    expect(screen.getByTestId('v')).toHaveTextContent('9000')
    expect(seen.every((n) => n >= 50 && n <= 9000)).toBe(true)
  })

  it('does not emit 0 when clearing input with Backspace and restores value on blur', async () => {
    const user = userEvent.setup()
    const onSet = vi.fn()
    render(
      <StepRow
        label="同屏行数"
        min={1}
        max={15}
        step={1}
        value={2}
        onSet={onSet}
      />,
    )
    const input = screen.getByRole('textbox', { name: '同屏行数' })
    await user.click(input)
    await user.keyboard('{Backspace}')
    expect(onSet).not.toHaveBeenCalled()
    await user.tab()
    expect(onSet).not.toHaveBeenCalled()
    expect(input).toHaveValue('2')
  })

  it('hint ⓘ renders with the explanation as its accessible name', () => {
    render(
      <StepRow
        label="垂直偏移"
        min={-600}
        max={600}
        step={6}
        value={0}
        onSet={() => {}}
        hint="正值上移，负值下移"
      />,
    )
    expect(
      screen.getByRole('note', { name: '正值上移，负值下移' }),
    ).toBeInTheDocument()
  })
})

describe('Button primary (the one solid block)', () => {
  it('defaults to type=button (no accidental form submits)', () => {
    render(<Button variant="primary">保存</Button>)
    expect(screen.getByRole('button', { name: '保存' })).toHaveAttribute(
      'type',
      'button',
    )
  })

  it('with type=submit, submits the enclosing form exactly once', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <Button variant="primary" type="submit">
          提交
        </Button>
      </form>,
    )
    await user.click(screen.getByRole('button', { name: '提交' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})
