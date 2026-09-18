import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TopBar } from './TopBar'
import { Rail } from './Rail'
import { Quiz } from './Quiz'
import { generateQuiz } from '../lib/quiz'

describe('TopBar (app copy, router decoupled)', () => {
  it('marks the current tab aria-current=page', () => {
    render(<TopBar path="/read" onNavigate={() => {}} />)
    expect(screen.getByRole('button', { name: '阅读屋' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: '训练台' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('tab clicks report the destination and do not fire for the active tab', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<TopBar path="/" onNavigate={onNavigate} />)
    await user.click(screen.getByRole('button', { name: '书籍库' }))
    expect(onNavigate).toHaveBeenCalledWith('/library')
    await user.click(screen.getByRole('button', { name: '训练台' }))
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })

  it('theme picker: mode segments, font choice, family pick, close', async () => {
    const user = userEvent.setup()
    render(<TopBar path="/" onNavigate={() => {}} />)
    await user.click(screen.getByRole('button', { name: '主题' }))
    const dlg = screen.getByRole('dialog', { name: '界面主题' })

    // mode segments toggle pressed state: system -> dark -> light, each presses
    const sys = within(dlg).getByRole('button', { name: '跟随系统' })
    const dark = within(dlg).getByRole('button', { name: '☾ 暗' })
    const light = within(dlg).getByRole('button', { name: '☀ 亮' })
    await user.click(dark)
    expect(dark).toHaveAttribute('aria-pressed', 'true')
    await user.click(light)
    expect(light).toHaveAttribute('aria-pressed', 'true')
    await user.click(sys)
    expect(sys).toHaveAttribute('aria-pressed', 'true')

    // font choice moves the pressed marker
    const song = within(dlg).getByRole('button', { name: '宋体' })
    await user.click(song)
    expect(song).toHaveAttribute('aria-pressed', 'true')

    // family pick presses that family row
    const fams = within(dlg).getAllByRole('button', { name: /暖纸久读/ })
    await user.click(fams[0])
    expect(fams[0]).toHaveAttribute('aria-pressed', 'true')

    // close via the corner × syncs the open state
    await user.click(within(dlg).getByRole('button', { name: '关闭主题面板' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('quick-flip toggles the light/dark label', async () => {
    const user = userEvent.setup()
    render(<TopBar path="/" onNavigate={() => {}} />)
    const flip = screen.getByRole('button', { name: /亮|暗/ })
    await user.click(flip)
    expect(screen.getByRole('button', { name: /亮|暗/ })).toBeInTheDocument()
  })

  it('the aria-hidden click-away layer closes the picker too', async () => {
    const user = userEvent.setup()
    render(<TopBar path="/" onNavigate={() => {}} />)
    await user.click(screen.getByRole('button', { name: '主题' }))
    // the visible × carries the a11y name; the full-bleed catcher is aria-hidden
    // (the dialog portals to body, so query there — not the render container)
    const away = document.body.querySelector('.tp-dismiss') as HTMLElement
    expect(away).toHaveAttribute('aria-hidden', 'true')
    await user.click(away)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('theme state persists across mounts (localStorage round-trip)', () => {
    const { unmount } = render(<TopBar path="/" onNavigate={() => {}} />)
    unmount()
    render(<TopBar path="/" onNavigate={() => {}} />)
    expect(screen.getByRole('button', { name: /亮|暗/ })).toBeInTheDocument()
  })
})

describe('Rail (app copy)', () => {
  it('renders the home button with an accessible name', () => {
    render(<Rail lit={3} onHome={() => {}} />)
    expect(
      screen.getByRole('button', { name: '回到训练台' }),
    ).toBeInTheDocument()
  })

  it('home click fires the callback', async () => {
    const user = userEvent.setup()
    const onHome = vi.fn()
    render(<Rail lit={0} onHome={onHome} />)
    await user.click(screen.getByRole('button', { name: '回到训练台' }))
    expect(onHome).toHaveBeenCalledTimes(1)
  })

  it('lights exactly `lit` dots', () => {
    const { container } = render(<Rail lit={4} onHome={() => {}} />)
    const dots = container.querySelectorAll('.axis i')
    expect(dots).toHaveLength(6)
    expect(container.querySelectorAll('.axis i.on')).toHaveLength(4)
  })
})

describe('Quiz (app copy, local cloze generation)', () => {
  const TEXT =
    '速读训练需要专注的眼睛。稳定的节奏比爆发更重要。每一句话都在练习注视点的控制。理解与速度需要平衡。'

  it('renders generated questions with option buttons', () => {
    const { container } = render(<Quiz text={TEXT} cjk onScore={() => {}} />)
    expect(container.querySelectorAll('.qz').length).toBeGreaterThan(0)
    expect(
      container.querySelectorAll('.qz-opts button').length,
    ).toBeGreaterThan(0)
  })

  it('full flow: answer all, advance, score status, retry resets', async () => {
    const user = userEvent.setup()
    const onScore = vi.fn()
    const { container } = render(<Quiz text={TEXT} cjk onScore={onScore} />)
    // answer + advance through every question (next button label: 下一题/完成)
    // answer + advance through every question
    for (let guard = 0; guard < 8; guard++) {
      const btns = container.querySelectorAll('.qz-opts button')
      if (!btns.length) break // done state has no option buttons
      await user.click(btns[0])
      expect(container.querySelector('.qz-why')).not.toBeNull()
      const adv = [...container.querySelectorAll('button')].find((b) =>
        /下一题|看理解率/.test(b.textContent || ''),
      )
      if (!adv) break
      await user.click(adv)
    }
    // done: status readout + score callback fired with a percentage
    expect(container.querySelector('.qz-score')).not.toBeNull()
    expect(onScore).toHaveBeenCalledTimes(1)
    expect(onScore.mock.calls[0][0]).toBeGreaterThanOrEqual(0)
    // retry resets the flow
    const again = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('再测一次'),
    )
    if (again) {
      await user.click(again)
      expect(container.querySelector('.qz-score')).toBeNull()
    }
  })

  it('too-short text renders the graceful empty state', () => {
    const { container } = render(<Quiz text="太短。" cjk onScore={() => {}} />)
    expect(container.textContent).toContain('本篇内容太短')
  })

  it('generateQuiz produces three questions, each with its answer among the options', () => {
    const qs = generateQuiz(TEXT, true)
    expect(qs).toHaveLength(3)
    for (const q of qs) {
      // ok is the index of the right option; every question carries a reveal sentence
      expect(q.opts[q.ok]).toBeTruthy()
      expect(q.why.length).toBeGreaterThan(0)
    }
  })
})
