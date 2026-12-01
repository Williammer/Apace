import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SessionStats, type StatsSession } from './SessionStats'

const BOOKS = [{ id: 'b1', cjk: true }]
const T = (s: string) => new Date(s).getTime()

// Hand-computable fixture: three sessions, oldest first below.
//   chrono order = C (9/14, 500wpm, 80%, 600s, light), B (9/15, 250wpm, —, 60s, dark), A (9/16, 520wpm, 67%, 120s, light)
const SESSIONS: StatsSession[] = [
  {
    id: 'a',
    book_id: 'b1',
    mode: 'rsvp',
    wpm: 520,
    comp: 67,
    duration_ms: 120000,
    finished_at: T('2026-09-16T10:00:00Z'),
    theme_mode: 'light',
  },
  {
    id: 'b',
    book_id: 'b1',
    mode: 'flash',
    wpm: 250,
    duration_ms: 60000,
    finished_at: T('2026-09-15T10:00:00Z'),
    theme_mode: 'dark',
  },
  {
    id: 'c',
    book_id: 'b1',
    mode: 'read',
    wpm: 500,
    comp: 80,
    duration_ms: 600000,
    finished_at: T('2026-09-14T10:00:00Z'),
    theme_mode: 'light',
  },
]

// Chart geometry (constants in the component): W=560 H=156 P={l:36,r:46,t:14,b:20}
const PL = 36,
  PR = 46,
  PT = 14,
  PB = 20
const xAt = (i: number, n: number) =>
  PL + (i * (560 - PL - PR)) / Math.max(1, n - 1)
const yAt = (v: number, lo: number, hi: number) =>
  PT + (1 - (v - lo) / (hi - lo)) * (156 - PT - PB)

// wpm band is [300,500]; lo = min(min(allV)*0.82=205, 300-60=240) = 205, hi = max(520*1.12, 560) = 582.4
const WPM_LO = 205,
  WPM_HI = 582.4

function renderStats() {
  const onAllRecords = vi.fn()
  const utils = render(
    <SessionStats
      sessions={SESSIONS}
      books={BOOKS}
      onAllRecords={onAllRecords}
    />,
  )
  return { ...utils, onAllRecords }
}

describe('SessionStats table', () => {
  it('renders one row per session (newest first) with dates, modes, comp and durations', () => {
    renderStats()
    const table = screen.getByRole('table')
    // dates newest-first
    expect(within(table).getAllByRole('row')).toHaveLength(4) // header + 3
    expect(table).toHaveTextContent('9/16')
    expect(table).toHaveTextContent('9/15')
    expect(table).toHaveTextContent('9/14')
    // mode names via the local map
    expect(table).toHaveTextContent('逐词快闪')
    expect(table).toHaveTextContent('行组闪视')
    expect(table).toHaveTextContent('伴读')
    // comp column: present vs em-dash
    expect(table).toHaveTextContent('67%')
    expect(table).toHaveTextContent('80%')
    expect(table).toHaveTextContent('—')
    // durations mm:ss
    expect(table).toHaveTextContent('2:00')
    expect(table).toHaveTextContent('1:00')
    expect(table).toHaveTextContent('10:00')
    // theme marks: dark = moon capsule
    expect(table.querySelector('.tdot.moon')).toBeInTheDocument()
    expect(table.querySelectorAll('.tdot.sun')).toHaveLength(2)
  })

  it('judges each speed against the band (fast/slow/ok)', () => {
    renderStats()
    const cells = [...document.querySelectorAll('.tb tbody .jd')].map(
      (c) => c.textContent,
    )
    expect(cells).toEqual(['↑ 偏快', '↓ 偏慢', '在区间']) // 520 fast, 250 slow, 500 ok
  })

  it('falls back to the raw mode string for unknown modes', () => {
    render(
      <SessionStats
        sessions={[
          {
            id: 'x',
            book_id: 'b1',
            mode: 'future-mode',
            wpm: 300,
            duration_ms: 1000,
            finished_at: T('2026-09-16T10:00:00Z'),
          },
        ]}
        books={BOOKS}
      />,
    )
    expect(screen.getByRole('table')).toHaveTextContent('future-mode')
  })

  it('zone bar geometry: dot at wpm/800, band across the comfort zone', () => {
    const { container } = renderStats()
    const bars = [...container.querySelectorAll('.rbar')]
    // 250 wpm -> 31.25%; 520 -> 65%; 500 -> 62.5%
    const dotOf = (b: Element) => b.querySelector('.dot') as HTMLElement
    const lefts = bars.map((b) => dotOf(b).style.left)
    expect(lefts).toContain('31.25%')
    expect(lefts).toContain('65%')
    expect(lefts).toContain('62.5%')
    // band: 300/800=37.5% .. 500/800=62.5% -> width 25%
    for (const b of bars) {
      const band = b.querySelector('.band') as HTMLElement
      expect(band.style.left).toBe('37.5%')
      expect(band.style.width).toBe('25%')
    }
    // aria carries the numbers it draws
    expect(bars[0].getAttribute('aria-label')).toBe('速度 520，舒适区 300–500')
  })

  it('caps at six rows, newest first', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({
      id: `s${i}`,
      book_id: 'b1',
      mode: 'rsvp',
      wpm: 300 + i,
      duration_ms: 60000,
      finished_at: i,
    }))
    render(<SessionStats sessions={many} books={BOOKS} />)
    expect(screen.getAllByRole('row')).toHaveLength(7)
  })

  it('empty state; records link optional', async () => {
    const user = userEvent.setup()
    render(<SessionStats sessions={[]} books={BOOKS} />)
    expect(screen.getByText(/还没有训练记录/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /全部记录/ }),
    ).not.toBeInTheDocument()
    // with the callback the link appears and reports
    const onAllRecords = vi.fn()
    render(
      <SessionStats sessions={[]} books={BOOKS} onAllRecords={onAllRecords} />,
    )
    await user.click(screen.getByRole('button', { name: /全部记录/ }))
    expect(onAllRecords).toHaveBeenCalledTimes(1)
  })
})

describe('SessionStats trend chart', () => {
  const getPolyline = (key: 'l' | 'd') =>
    document.querySelector(`.trend polyline.${key === 'l' ? 'ln-l' : 'ln-d'}`)
  const pts = (el: Element) =>
    (el.getAttribute('points') || '')
      .trim()
      .split(' ')
      .map((p) => p.split(',').map(Number))

  it('wpm dimension: exact axis, comfort band, dual series geometry', () => {
    renderStats()
    const svg = screen.getByRole('img', { name: '近六次趋势图' })
    // ticks: [200,400,600] filtered to (240, 582.4) -> only 400
    const tickNums = [...svg.querySelectorAll('.tick')].map(
      (t) => t.textContent,
    )
    expect(tickNums).toContain('400')
    expect(tickNums).not.toContain('200')
    expect(tickNums).not.toContain('600')
    // x tick labels on even chrono indexes only (C 9/14 and A 9/16)
    expect(tickNums).toContain('9/14')
    expect(tickNums).toContain('9/16')
    expect(tickNums).not.toContain('9/15')
    // comfort band rect: x=36, width=560-36-46=478
    const band = svg.querySelector('rect.band') as SVGRectElement
    expect(Number(band.getAttribute('x'))).toBe(PL)
    expect(Number(band.getAttribute('width'))).toBe(560 - PL - PR)
    // sun line through C(i0,500) and A(i2,520)
    const sun = getPolyline('l')
    const p = pts(sun)
    expect(p).toHaveLength(2)
    expect(p[0][0]).toBeCloseTo(xAt(0, 3), 5)
    expect(p[0][1]).toBeCloseTo(yAt(500, WPM_LO, WPM_HI), 1)
    expect(p[1][0]).toBeCloseTo(xAt(2, 3), 5)
    expect(p[1][1]).toBeCloseTo(yAt(520, WPM_LO, WPM_HI), 1)
    // moon B is a single point: no line, one hollow dot with its <title>
    expect(getPolyline('d')).toBeNull()
    const moonDot = svg.querySelector('.dt-d') as SVGCircleElement
    expect(moonDot).toBeInTheDocument()
    expect(Number(moonDot.getAttribute('cx'))).toBeCloseTo(xAt(1, 3), 5)
    expect(Number(moonDot.getAttribute('cy'))).toBeCloseTo(
      yAt(250, WPM_LO, WPM_HI),
      1,
    )
    expect(moonDot.querySelector('title')?.textContent).toContain('250')
    // series value labels: last sun value
    const nums = [...svg.querySelectorAll('.num')].map((n) => n.textContent)
    expect(nums).toContain('520')
  })

  it('switching to 理解率 re-axes to percentages and keeps the hollow/solid split', async () => {
    const user = userEvent.setup()
    renderStats()
    await user.click(screen.getByRole('button', { name: '理解率' }))
    const svg = screen.getByRole('img', { name: '近六次趋势图' })
    const tickNums = [...svg.querySelectorAll('.tick')].map(
      (t) => t.textContent,
    )
    expect(tickNums).toContain('30')
    expect(tickNums).toContain('60')
    expect(tickNums).not.toContain('90')
    // lo=0, hi=80*1.12=89.6; sun line C(80) -> A(67)
    const p = pts(getPolyline('l'))
    expect(p[0][1]).toBeCloseTo(yAt(80, 0, 89.6), 1)
    expect(p[1][1]).toBeCloseTo(yAt(67, 0, 89.6), 1)
    // B has no comp: no moon dot at all
    expect(svg.querySelector('.dt-d')).toBeNull()
    // percentage suffix on the value label
    expect(
      [...svg.querySelectorAll('.num')].map((n) => n.textContent),
    ).toContain('67%')
    // no comfort band in this dimension
    expect(svg.querySelector('rect.band')).toBeNull()
  })

  it('switching to 用时 plots seconds with its own tick set', async () => {
    const user = userEvent.setup()
    renderStats()
    await user.click(screen.getByRole('button', { name: '用时' }))
    const svg = screen.getByRole('img', { name: '近六次趋势图' })
    const tickNums = [...svg.querySelectorAll('.tick')].map(
      (t) => t.textContent,
    )
    // [120,300,600,900,1800] filtered to (0, 672) -> 120,300,600
    for (const t of ['120', '300', '600']) expect(tickNums).toContain(t)
    expect(tickNums).not.toContain('900')
    // lo=0 hi=600*1.12=672; moon B(60s) single hollow dot with 秒 title
    const moonDot = svg.querySelector('.dt-d') as SVGCircleElement
    expect(Number(moonDot.getAttribute('cy'))).toBeCloseTo(yAt(60, 0, 672), 1)
    expect(moonDot.querySelector('title')?.textContent).toContain('60 秒')
  })

  it('dimension with no data shows the empty readout', async () => {
    const user = userEvent.setup()
    render(
      <SessionStats
        sessions={[
          {
            id: 'a',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 400,
            duration_ms: 1000,
            finished_at: T('2026-09-16T10:00:00Z'),
          },
        ]}
        books={BOOKS}
      />,
    )
    await user.click(screen.getByRole('button', { name: '理解率' }))
    expect(screen.getByText('该维度还没有数据')).toBeInTheDocument()
  })

  it('keeps SVG coordinates finite when sub-500ms duration or 0% comprehension rounds to zero', async () => {
    const user = userEvent.setup()
    render(
      <SessionStats
        sessions={[
          {
            id: 'z',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 600,
            comp: 0,
            duration_ms: 200,
            finished_at: T('2026-09-16T10:00:00Z'),
          },
        ]}
        books={BOOKS}
      />,
    )
    for (const dimName of ['用时', '理解率']) {
      await user.click(screen.getByRole('button', { name: dimName }))
      const svg = screen.getByRole('img', { name: '近六次趋势图' })
      const dot = svg.querySelector('circle') as SVGCircleElement
      expect(Number.isFinite(Number(dot.getAttribute('cy')))).toBe(true)
    }
  })
})

describe('SessionStats boundary killers', () => {
  const T0 = T('2026-09-16T10:00:00Z')
  it('english books use the 200-400 band for bar and verdict', () => {
    const { container } = render(
      <SessionStats
        sessions={[
          {
            id: 'e',
            book_id: 'b2',
            mode: 'rsvp',
            wpm: 300,
            duration_ms: 1000,
            finished_at: T0,
          },
        ]}
        books={[
          { id: 'b1', cjk: true },
          { id: 'b2', cjk: false },
        ]}
      />,
    )
    const bar = container.querySelector('.rbar') as HTMLElement
    expect(bar.getAttribute('aria-label')).toBe('速度 300，舒适区 200–400')
    expect((bar.querySelector('.band') as HTMLElement).style.left).toBe('25%')
    expect((bar.querySelector('.dot') as HTMLElement).style.left).toBe('37.5%')
    expect(document.querySelector('.tb tbody .jd')?.textContent).toBe('在区间')
  })

  it('zone bar dots clamp to [2%, 98%]', () => {
    const { container } = render(
      <SessionStats
        sessions={[
          {
            id: 'hi',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 8000,
            duration_ms: 1,
            finished_at: T0,
          },
          {
            id: 'lo',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 1,
            duration_ms: 1,
            finished_at: T0 - 1,
          },
        ]}
        books={[{ id: 'b1', cjk: true }]}
      />,
    )
    const dots = [...container.querySelectorAll('.rbar .dot')] as HTMLElement[]
    expect(dots.map((d) => d.style.left)).toEqual(['98%', '2%'])
  })

  it('table rows run newest first (chrono reversal in the chart input too)', () => {
    renderStats()
    const firstRow = document.querySelector('.tb tbody tr') as HTMLElement
    expect(firstRow.textContent).toContain('9/16')
    const lastRow = [
      ...document.querySelectorAll('.tb tbody tr'),
    ].pop() as HTMLElement
    expect(lastRow.textContent).toContain('9/14')
  })

  it('exact band-edge speeds stay 在区间 (300 and 500 for CJK)', () => {
    render(
      <SessionStats
        sessions={[
          {
            id: 'edge1',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 300,
            duration_ms: 1,
            finished_at: T0,
          },
          {
            id: 'edge2',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 500,
            duration_ms: 1,
            finished_at: T0 - 1,
          },
        ]}
        books={[{ id: 'b1', cjk: true }]}
      />,
    )
    const verdicts = [...document.querySelectorAll('.tb tbody .jd')].map(
      (c) => c.textContent,
    )
    expect(verdicts).toEqual(['在区间', '在区间'])
  })

  it('single-point series anchors at the left axis (x division guard)', () => {
    const { container } = render(
      <SessionStats
        sessions={[
          {
            id: 'one',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 400,
            comp: 60,
            duration_ms: 1,
            finished_at: T0,
          },
        ]}
        books={[{ id: 'b1', cjk: true }]}
      />,
    )
    const dot = container.querySelector('.trend .dt-l') as SVGCircleElement
    expect(Number(dot.getAttribute('cx'))).toBe(PL)
  })

  it('section footnote and the exact records-link label ship', async () => {
    const user = userEvent.setup()
    const onAllRecords = vi.fn()
    render(
      <SessionStats
        sessions={SESSIONS}
        books={BOOKS}
        onAllRecords={onAllRecords}
      />,
    )
    expect(
      screen.getByText('舒适区 中 300–500 / 英 200–400 · 判定按各自区间'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '全部记录 ›' }))
    expect(onAllRecords).toHaveBeenCalledTimes(1)
  })
})

describe('SessionStats chart geometry extras', () => {
  // speeds hugging the band make band±60 dominate lo/hi:
  // lo = min(350*.82=287, 300-60=240) = 240; hi = max(360*1.12=403.2, 500+60=560) = 560
  it('band-dominated axis: tick line spans 36..514, value label offset from the dot', () => {
    const { container } = render(
      <SessionStats
        sessions={[
          {
            id: 'x1',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 350,
            duration_ms: 1,
            finished_at: 1,
          },
          {
            id: 'x2',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 360,
            duration_ms: 1,
            finished_at: 2,
          },
        ]}
        books={[{ id: 'b1', cjk: true }]}
      />,
    )
    const svg = container.querySelector('.trend') as SVGSVGElement
    const gridLine = svg.querySelector('line.grid') as SVGLineElement
    expect(Number(gridLine.getAttribute('x1'))).toBe(PL)
    expect(Number(gridLine.getAttribute('x2'))).toBe(560 - PR)
    // ticks inside (240, 560): 400 only
    const tickNums = [...svg.querySelectorAll('.tick')].map(
      (t) => t.textContent,
    )
    expect(tickNums).toContain('400')
    expect(tickNums).not.toContain('200')
    expect(tickNums).not.toContain('600')
    // band rect height exact: y(300)-y(500) with lo=240 hi=560
    const band = svg.querySelector('rect.band') as SVGRectElement
    expect(Number(band.getAttribute('height'))).toBeCloseTo(
      yAt(300, 240, 560) - yAt(500, 240, 560),
      1,
    )
    // value label sits right of the last dot
    const num = svg.querySelector('.num') as SVGTextElement
    // the value label anchors the series' LAST dot
    const dots = svg.querySelectorAll('.dt-l')
    const dot = dots[dots.length - 1] as SVGCircleElement
    expect(Number(num.getAttribute('x'))).toBeCloseTo(
      Number(dot.getAttribute('cx')) + 8,
      1,
    )
    expect(Number(num.getAttribute('y'))).toBeCloseTo(
      Number(dot.getAttribute('cy')) + 4,
      1,
    )
    // y-tick label anchors left of the axis
    const tickText = [...svg.querySelectorAll('.tick')].find(
      (t) => t.textContent === '400',
    ) as SVGTextElement
    expect(Number(tickText.getAttribute('x'))).toBeCloseTo(PL - 6, 5)
    // x tick label sits on the baseline
    const dayLabel = [...svg.querySelectorAll('.tick')].find((t) =>
      t.textContent?.includes('/'),
    ) as SVGTextElement
    expect(Number(dayLabel.getAttribute('y'))).toBe(156 - 6)
  })

  it('mixed CJK/English books drop the comfort band (rows.some guard)', () => {
    const { container } = render(
      <SessionStats
        sessions={[
          {
            id: 'm1',
            book_id: 'b1',
            mode: 'rsvp',
            wpm: 350,
            duration_ms: 1,
            finished_at: 1,
          },
          {
            id: 'm2',
            book_id: 'b2',
            mode: 'rsvp',
            wpm: 300,
            duration_ms: 1,
            finished_at: 2,
          },
        ]}
        books={[
          { id: 'b1', cjk: true },
          { id: 'b2', cjk: false },
        ]}
      />,
    )
    expect(container.querySelector('.trend rect.band')).toBeNull()
  })

  it('unknown book ids default to the CJK band', () => {
    render(
      <SessionStats
        sessions={[
          {
            id: 'u',
            book_id: 'ghost',
            mode: 'rsvp',
            wpm: 350,
            duration_ms: 1,
            finished_at: 1,
          },
        ]}
        books={[{ id: 'b1', cjk: false }]}
      />,
    )
    const bar = document.querySelector('.rbar') as HTMLElement
    expect(bar.getAttribute('aria-label')).toBe('速度 350，舒适区 300–500')
  })

  it('theme capsules carry their glyphs and words', () => {
    renderStats()
    const capsules = [...document.querySelectorAll('.tdot')]
    expect(capsules[0]).toHaveTextContent('☀亮')
    expect(capsules[1]).toHaveTextContent('☾暗')
    expect(capsules[2]).toHaveTextContent('☀亮')
  })
})
