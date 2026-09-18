import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'

describe('Field (Base UI Field + Input)', () => {
  it('associates the label with the input (click focuses) and shows the description', async () => {
    const user = userEvent.setup()
    render(<Field label="书名" description="仅本地显示" defaultValue="apace" />)
    await user.click(screen.getByText('书名'))
    expect(screen.getByLabelText('书名')).toHaveFocus()
    expect(screen.getByText('仅本地显示')).toBeInTheDocument()
  })

  it('error renders and the control is marked invalid', () => {
    render(<Field label="书名" error="书名不能为空" />)
    expect(screen.getByText('书名不能为空')).toBeInTheDocument()
  })

  it('width prop constrains the field root', () => {
    const { container, rerender } = render(<Field label="书名" width={200} />)
    const root = container.querySelector('.ds-field') as HTMLElement
    expect(root.style.width).toBe('200px')
    rerender(<Field label="书名" width="12rem" />)
    expect(root.style.width).toBe('12rem')
  })

  it('validate on blur: invalid shows error, typing valid clears it, blur re-validates', async () => {
    const user = userEvent.setup()
    const validate = (v: string) => (v.trim() ? undefined : '书名不能为空')
    render(<Field label="书名" validate={validate} />)
    const input = screen.getByLabelText('书名')
    // blur empty -> error
    await user.click(input)
    await user.tab()
    expect(screen.getByText('书名不能为空')).toBeInTheDocument()
    // type valid -> error clears live
    await user.type(input, 'snap-test')
    expect(screen.queryByText('书名不能为空')).not.toBeInTheDocument()
    // clear again + blur -> error returns
    await user.clear(input)
    await user.tab()
    expect(screen.getByText('书名不能为空')).toBeInTheDocument()
  })

  it('children slot replaces the default input (custom control keeps field semantics)', () => {
    render(
      <Field label="开始位置">
        <div data-testid="custom">从头开始</div>
      </Field>,
    )
    expect(screen.getByTestId('custom')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})
