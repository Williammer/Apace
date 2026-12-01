import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Chart, type ChartSeries } from './Chart'

const SOLID: ChartSeries = {
  key: 'l',
  points: [
    { i: 0, v: 300, title: '9/16 · 300', label: '300' },
    { i: 1, v: 360, title: '9/17 · 360', label: '360' },
  ],
}
const DASHED: ChartSeries = {
  key: 'd',
  dashed: true,
  points: [{ i: 2, v: 430, title: '9/18 · 430', label: '430' }],
}

function rendered(props: Partial<Parameters<typeof Chart>[0]> = {}) {
  return render(
    <Chart
      categories={['9/16', '9/17', '9/18']}
      series={[SOLID, DASHED]}
      ticks={[200, 400]}
      ariaLabel="趋势图测试"
      {...props}
    />,
  )
}

describe('Chart (dual-series trend on .trend)', () => {
  it('renders an img-role svg with the aria label', () => {
    const { container } = rendered()
    const svg = container.querySelector('svg.trend') as SVGSVGElement
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute('role', 'img')
    expect(svg).toHaveAttribute('aria-label', '趋势图测试')
  })

  it('empty series renders the empty state instead of the svg', () => {
    const { container, getByText } = rendered({
      series: [{ key: 'l', points: [] }],
      emptyText: '该维度还没有数据',
    })
    expect(container.querySelector('svg.trend')).toBeNull()
    expect(getByText('该维度还没有数据')).toBeInTheDocument()
  })

  it('solid series draws a polyline, dashed class encodes the dark series', () => {
    const { container } = rendered()
    const lines = container.querySelectorAll('polyline')
    expect(lines).toHaveLength(1) // the dashed series has a single point — no line
    expect(lines[0]).toHaveClass('ln-l')
    // both series still get their dots, hollow for the dashed one
    expect(container.querySelectorAll('circle.dt-l')).toHaveLength(2)
    expect(container.querySelectorAll('circle.dt-d')).toHaveLength(1)
  })

  it('dots carry the host-formatted title; last points carry the label', () => {
    const { container } = rendered()
    const titles = [...container.querySelectorAll('circle title')].map(
      (t) => t.textContent,
    )
    expect(titles).toEqual(['9/16 · 300', '9/17 · 360', '9/18 · 430'])
    const nums = [...container.querySelectorAll('.num')].map(
      (n) => n.textContent,
    )
    expect(nums).toEqual(['360', '430'])
  })

  it('band renders behind the series with its title; out-of-domain ticks drop', () => {
    const { container } = rendered({
      ticks: [200, 9900],
      band: { lo: 300, hi: 500, title: '舒适区 300–500' },
    })
    const band = container.querySelector('rect.band') as SVGRectElement
    expect(band.querySelector('title')).toHaveTextContent('舒适区 300–500')
    const tickTexts = [...container.querySelectorAll('.tick')].map(
      (t) => t.textContent,
    )
    expect(tickTexts).toContain('200')
    expect(tickTexts).not.toContain('9900')
  })

  it('category labels draw on every other slot', () => {
    const { container } = rendered()
    const texts = [...container.querySelectorAll('.tick')].map(
      (t) => t.textContent,
    )
    expect(texts).toContain('9/16')
    expect(texts).not.toContain('9/17')
  })

  it('produces finite SVG coordinates when all plotted values are zero', () => {
    const { container } = rendered({
      categories: ['9/16'],
      series: [
        {
          key: 'l',
          points: [{ i: 0, v: 0, title: '9/16 · 0 秒', label: '0' }],
        },
      ],
      ticks: [120, 300],
    })
    const circle = container.querySelector('circle.dt-l') as SVGCircleElement
    const label = container.querySelector('text.num') as SVGTextElement
    expect(Number.isFinite(Number(circle.getAttribute('cy')))).toBe(true)
    expect(Number.isFinite(Number(label.getAttribute('y')))).toBe(true)
  })
})
