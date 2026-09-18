import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button (variant family: primary / quiet / tab)', () => {
  it('primary variant uses the vc-go skin and defaults to type=button', () => {
    render(<Button variant="primary">开始训练</Button>)
    const b = screen.getByRole('button', { name: '开始训练' })
    expect(b.className).toContain('vc-go')
    expect(b).toHaveAttribute('type', 'button')
  })

  it('quiet variant matches the TopBar acts-button family (outlined, muted)', () => {
    render(<Button variant="quiet">主题</Button>)
    expect(screen.getByRole('button', { name: '主题' }).className).toContain(
      'ds-btn-quiet',
    )
  })

  it('primary-sm variant uses the inline vc-go-sm skin', () => {
    render(<Button variant="primary-sm">做理解测验</Button>)
    expect(
      screen.getByRole('button', { name: '做理解测验' }).className,
    ).toContain('vc-go-sm')
  })

  it('link variant is the borderless inline text link', () => {
    render(<Button variant="link">全部记录 ›</Button>)
    const b = screen.getByRole('button', { name: /全部记录/ })
    expect(b.className).toContain('ds-btn-link')
  })

  it('tab variant marks the active tab with aria-current=page', () => {
    render(
      <>
        <Button variant="tab" active>
          训练台
        </Button>
        <Button variant="tab">阅读屋</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: '训练台' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: '阅读屋' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('click fires onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>保存</Button>)
    await user.click(screen.getByRole('button', { name: '保存' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('forwards rest props to the DOM (render-prop hosts merge a11y state in)', () => {
    render(
      <Button variant="quiet" aria-expanded aria-haspopup="dialog">
        主题
      </Button>,
    )
    const b = screen.getByRole('button', { name: '主题' })
    expect(b).toHaveAttribute('aria-expanded', 'true')
    expect(b).toHaveAttribute('aria-haspopup', 'dialog')
  })
})

describe('Button mutation killers', () => {
  it('tab active state adds the on class (band fill hook)', () => {
    const { container } = render(
      <>
        <Button variant="tab" active>
          训练台
        </Button>
        <Button variant="tab">阅读屋</Button>
      </>,
    )
    const btns = container.querySelectorAll('.ds-btn-tab')
    expect(btns[0].className).toContain('on')
    expect(btns[1].className).not.toContain('on')
  })

  it('aria-current is emitted ONLY for tab variant, never quiet/primary', () => {
    render(
      <>
        <Button variant="quiet" active>
          主题
        </Button>
        <Button variant="primary" active>
          开始
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: '主题' })).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getByRole('button', { name: '开始' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('aria-pressed is emitted for quiet with explicit active only', () => {
    render(
      <>
        <Button variant="quiet" active>
          ☾
        </Button>
        <Button variant="quiet">主题</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: '☾' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '主题' })).not.toHaveAttribute(
      'aria-pressed',
    )
  })
})
