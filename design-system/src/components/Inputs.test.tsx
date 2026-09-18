import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Select } from './Select'
import { Slider } from './Slider'

// One open-interaction per file: Base UI's Select leaks jsdom-global listeners after the
// first open, so every later popup in the SAME file stays closed. Pair-form options are
// exercised through the same single flow (labels shown, raw values reported back).
const OPTS: { value: string; label: string }[] = [
  { value: 'start', label: '从头开始' },
  { value: 'cont', label: '从上次位置继续（已读 42%）' },
  { value: '0', label: '第一章（0%）' },
]

function SelectHarness() {
  const [v, setV] = useState(OPTS[0].value)
  return (
    <>
      <Select ariaLabel="开始位置" value={v} onValue={setV} options={OPTS} />
      <output data-testid="v">{v}</output>
    </>
  )
}

function SliderHarness() {
  const [v, setV] = useState(18)
  return (
    <>
      <Slider ariaLabel="字号" value={v} onValue={setV} min={10} max={58} />
      <output data-testid="v">{v}</output>
    </>
  )
}

describe('Select (native, zoom-proof)', () => {
  it('trigger shows the current option label, not the raw stored value', () => {
    render(<SelectHarness />)
    expect(
      screen.getByRole('combobox', { name: '开始位置' }),
    ).toHaveDisplayValue('从头开始')
    expect(screen.getByTestId('v')).toHaveTextContent('start')
  })

  it('lists labels, picks an option, and reports the raw value', async () => {
    const user = userEvent.setup()
    render(<SelectHarness />)
    const combo = screen.getByRole('combobox', { name: '开始位置' })
    expect(
      within(combo)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['从头开始', '从上次位置继续（已读 42%）', '第一章（0%）'])
    await user.selectOptions(
      combo,
      within(combo).getByRole('option', { name: '从上次位置继续（已读 42%）' }),
    )
    expect(screen.getByTestId('v')).toHaveTextContent('cont')
  })
})

describe('Slider (Base UI Slider)', () => {
  it('exposes a slider with the label and current value', () => {
    render(<SliderHarness />)
    const s = screen.getByRole('slider')
    expect(s).toHaveAttribute('aria-valuenow', '18')
    // native range carries min/max as attributes (ARIA min/max would be redundant)
    expect(s).toHaveAttribute('min', '10')
    expect(s).toHaveAttribute('max', '58')
  })

  it('ArrowRight bumps by step and reports the new value', async () => {
    const user = userEvent.setup()
    render(<SliderHarness />)
    await user.click(screen.getByRole('slider'))
    await user.keyboard('{ArrowRight}')
    expect(screen.getByTestId('v')).toHaveTextContent('19')
  })
})
