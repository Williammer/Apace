import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ModeCard, ModeCardGroup } from './ModeCard'

const MODES = [
  { key: 'rsvp', title: '逐词快闪', desc: '文字定在一点闪现' },
  { key: 'flash', title: '行组闪视', desc: '几行一组翻页' },
  { key: 'blackout', title: '整段涂黑', desc: '读过的段落变暗' },
]

function Group() {
  const [mode, setMode] = useState('rsvp')
  return (
    <ModeCardGroup value={mode} onValue={setMode}>
      {MODES.map((m) => (
        <ModeCard key={m.key} title={m.title} desc={m.desc} value={m.key} />
      ))}
    </ModeCardGroup>
  )
}

describe('ModeCardGroup (Base UI ToggleGroup + Toggle)', () => {
  it('renders every card with title and desc', () => {
    render(<Group />)
    expect(screen.getByRole('button', { name: /逐词快闪/ })).toBeInTheDocument()
    expect(screen.getByText('几行一组翻页')).toBeInTheDocument()
  })

  it('is single-choice: pressing a card moves the pressed state', async () => {
    const user = userEvent.setup()
    render(<Group />)
    const rsvp = screen.getByRole('button', { name: /逐词快闪/ })
    const flash = screen.getByRole('button', { name: /行组闪视/ })
    expect(rsvp).toHaveAttribute('data-pressed', '')
    await user.click(flash)
    expect(flash).toHaveAttribute('data-pressed', '')
    expect(rsvp).not.toHaveAttribute('data-pressed')
  })
})
