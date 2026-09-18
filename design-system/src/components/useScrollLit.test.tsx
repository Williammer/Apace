import React from 'react'
import { act, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useScrollLit } from './useScrollLit'

// The hook must run inside a component — Probe calls it itself
function Probe() {
  const lit = useScrollLit()
  return <div data-testid="lit">{lit}</div>
}

describe('useScrollLit (scroll progress -> 0–6 dots)', () => {
  it('whole-page mode: maps scroll fraction to lit dots on scroll', async () => {
    // scrollHeight 1000, innerHeight 500 -> max scrollY 500
    vi.stubGlobal('scrollY', 0)
    vi.stubGlobal('innerHeight', 500)
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 1000,
      configurable: true,
    })
    const view = render(<Probe />)
    expect(view.getByTestId('lit')).toHaveTextContent('0')

    await act(async () => {})
    vi.stubGlobal('scrollY', 250) // 50% -> 3 dots
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
    expect(view.getByTestId('lit')).toHaveTextContent('3')

    vi.stubGlobal('scrollY', 5000) // clamps to 100% -> 6
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
    expect(view.getByTestId('lit')).toHaveTextContent('6')
    vi.unstubAllGlobals()
  })
})

describe('useScrollLit (element mode)', () => {
  it('tracks a referenced element crossing the viewport', async () => {
    vi.stubGlobal('innerHeight', 500)
    // jsdom rects are all-zero — stub geometry for the probe element
    const orig = Element.prototype.getBoundingClientRect.bind(Element.prototype)
    Element.prototype.getBoundingClientRect = function () {
      return this.hasAttribute('data-probe')
        ? ({ top: 200, height: 1000, bottom: 1200 } as DOMRect)
        : orig()
    }
    function ProbeEl({ r }: { r: React.RefObject<HTMLDivElement | null> }) {
      const lit = useScrollLit(r)
      return (
        <div ref={r} data-probe>
          <div data-testid="lit">{lit}</div>
        </div>
      )
    }
    const r = { current: null as HTMLDivElement | null }
    const view = render(<ProbeEl r={r} />)
    // f = (500-200)/1000 = 0.3 -> round(1.8) = 2
    await act(async () => {})
    expect(view.getByTestId('lit')).toHaveTextContent('2')
    Element.prototype.getBoundingClientRect = orig
    vi.unstubAllGlobals()
  })
})
