// Dual-series trend chart on a fixed viewBox (.trend family): light = solid line +
// filled dots, dark = dashed line + hollow dots — marks, not a second hue, tell the
// series apart. Domain shaping (which value, tick candidates, comfort band, unit
// formatting) belongs to the host; this renders geometry only. Extracted from
// SessionStats' TrendChart.

const W = 560
const H = 156
const P = { l: 36, r: 46, t: 14, b: 20 }

export interface ChartPoint {
  /** category slot index — x positions are slot-based and shared by all series */
  i: number
  /** plotted value; drives the y domain together with the band */
  v: number
  /** dot <title> text (the host formats units) */
  title: string
  /** trailing value label for the series' last dot (host formats units) */
  label: string
}

export interface ChartSeries {
  key: string
  /** dashed line + hollow dots — the dark-series encoding */
  dashed?: boolean
  points: ChartPoint[]
}

export function Chart({
  categories,
  series,
  ticks,
  band,
  padLow,
  ariaLabel = '趋势图',
  emptyText = '该维度还没有数据',
}: {
  /** x-axis slots; labels draw on every other slot to avoid crowding */
  categories: string[]
  series: ChartSeries[]
  /** candidate y gridlines — kept only when inside the computed domain */
  ticks: readonly number[]
  /** comfort-zone band: soft rect behind the series with a <title> */
  band?: { lo: number; hi: number; title: string }
  /** pad the low end to 82% of the minimum (keeps speed lines off the axis) */
  padLow?: boolean
  ariaLabel?: string
  emptyText?: string
}) {
  const all = series.flatMap((s) => s.points)
  if (!all.length)
    return (
      <div className="sub" style={{ padding: '12px 0' }}>
        {emptyText}
      </div>
    )

  let lo = 0
  let hi = Math.max(...all.map((p) => p.v)) * 1.12
  if (padLow) lo = Math.min(...all.map((p) => p.v)) * 0.82
  if (band) {
    lo = Math.min(lo, band.lo - 60)
    hi = Math.max(hi, band.hi + 60)
  }
  if (hi <= lo) hi = lo + 1
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b)
  const x = (i: number) =>
    P.l + (i * (W - P.l - P.r)) / Math.max(1, categories.length - 1)
  const shown = ticks.filter((v) => v > lo && v < hi)

  return (
    <svg
      className="trend"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={ariaLabel}
    >
      {band && (
        <rect
          className="band"
          x={P.l}
          y={y(band.hi)}
          width={W - P.l - P.r}
          height={Math.max(0, y(band.lo) - y(band.hi))}
        >
          <title>{band.title}</title>
        </rect>
      )}
      {shown.map((v) => (
        <g key={v}>
          <line className="grid" x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} />
          <text className="tick" x={P.l - 6} y={y(v) + 3} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {categories.map((c, i) =>
        i % 2 === 0 ? (
          <text key={i} className="tick" x={x(i)} y={H - 6} textAnchor="middle">
            {c}
          </text>
        ) : null,
      )}
      {series.map((s) =>
        s.points.length >= 2 ? (
          <polyline
            key={s.key}
            className={s.dashed ? 'ln-d' : 'ln-l'}
            points={s.points.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')}
          />
        ) : null,
      )}
      {series.map((s) =>
        s.points.map((p) => (
          <circle
            key={s.key + p.i}
            className={s.dashed ? 'dt-d' : 'dt-l'}
            cx={x(p.i)}
            cy={y(p.v)}
            r={4.5}
          >
            <title>{p.title}</title>
          </circle>
        )),
      )}
      {series.map((s) => {
        const last = s.points[s.points.length - 1]
        return last ? (
          <text
            key={'n' + s.key}
            className="num"
            x={x(last.i) + 8}
            y={y(last.v) + 4}
          >
            {last.label}
          </text>
        ) : null
      })}
    </svg>
  )
}
