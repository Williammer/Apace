import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { StarRating } from './StarRating'

function Harness(
  props: Omit<Parameters<typeof StarRating>[0], 'value' | 'onValue'> & {
    initial?: number
  },
) {
  const [v, setV] = useState(props.initial ?? 0)
  return (
    <>
      <StarRating {...props} value={v} onValue={setV} />
      <output data-testid="v">{v}</output>
    </>
  )
}

describe('StarRating (custom — Base UI has no rating)', () => {
  it('renders a radiogroup with one radio per star', () => {
    render(<Harness max={5} />)
    const group = screen.getByRole('radiogroup', { name: '评分' })
    expect(group).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(5)
  })

  it('clicking the 4th star selects 4 and marks exactly one radio checked', async () => {
    const user = userEvent.setup()
    render(<Harness max={5} />)
    await user.click(screen.getByRole('radio', { name: '4 星' }))
    expect(screen.getByTestId('v')).toHaveTextContent('4')
    const checked = screen
      .getAllByRole('radio')
      .filter((r) => r.getAttribute('aria-checked') === 'true')
    expect(checked).toHaveLength(1)
    expect(checked[0]).toHaveAccessibleName('4 星')
  })
})

describe('StarRating mutation killers', () => {
  it('unselected stars carry NO on class (visual lit-state contract)', () => {
    const { container } = render(<Harness initial={3} max={5} />)
    const on = container.querySelectorAll('.ds-stars button.on')
    expect(on).toHaveLength(3)
  })
})
