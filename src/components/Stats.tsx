import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { fmtTime, MODES } from '../lib/modes'
import { bandFor, judge, JUDGE_LABEL } from '../lib/analysis'
import type { Book, SessionRec } from '../db/schema'

// Last six sessions (v3-light layout): measurements table + a dual-series trend chart with switchable dimensions
// Series are distinguished by marks, not a second hue: light = solid line + filled dots, dark = dashed line + hollow dots

const fmtDay = (ms: number) => {
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

// Zone bar: the book's comfort band + current speed point on a 0–800 domain
export function RangeBar({ wpm, cjk }: { wpm: number; cjk: boolean }) {
  const [lo, hi] = bandFor(cjk)
  const pct = (v: number) => Math.max(2, Math.min(98, (v / 800) * 100))
  return (
    <div
      className="rbar"
      role="img"
      aria-label={`速度 ${wpm}，舒适区 ${lo}–${hi}`}
    >
      <i
        className="band"
        style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }}
      />
      <i className="dot" style={{ left: `${pct(wpm)}%` }} />
    </div>
  )
}

const DIMS = [
  { key: 'wpm', label: '速度' },
  { key: 'comp', label: '理解率' },
  { key: 'sec', label: '用时' },
] as const
type DimKey = (typeof DIMS)[number]['key']

interface Row {
  d: string
  sun: boolean
  wpm: number
  comp: number | null
  sec: number
  cjk: boolean
}

const TICKS: Record<DimKey, readonly number[]> = {
  wpm: [200, 400, 600],
  comp: [30, 60, 90],
  sec: [120, 300, 600, 900, 1800],
}

function TrendChart({ rows, dim }: { rows: Row[]; dim: DimKey }) {
  const W = 560,
    H = 156,
    P = { l: 36, r: 46, t: 14, b: 20 }
  const val = (r: Row): number | null =>
    dim === 'wpm' ? r.wpm : dim === 'comp' ? r.comp : r.sec
  const allV = rows.map(val).filter((v): v is number => v != null)
  if (!allV.length)
    return (
      <div className="sub" style={{ padding: '12px 0' }}>
        该维度还没有数据
      </div>
    )

  const allCjk = rows.every((r) => r.cjk)
  const band = allCjk ? bandFor(true) : null
  let lo = 0,
    hi = Math.max(...allV) * 1.12
  if (dim === 'wpm') {
    lo = Math.min(...allV) * 0.82
    if (band) {
      lo = Math.min(lo, band[0] - 60)
      hi = Math.max(hi, band[1] + 60)
    }
  }
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b)
  const x = (i: number) =>
    P.l + (i * (W - P.l - P.r)) / Math.max(1, rows.length - 1)
  const ticks = TICKS[dim].filter((v) => v > lo && v < hi)

  // The dual series splits by light/dark; dimensions without a value simply have no dot
  const mk = (sun: boolean) =>
    rows
      .map((r, i) => ({ i, v: val(r), r }))
      .filter((p) => p.v != null && p.r.sun === sun) as {
      i: number
      v: number
      r: Row
    }[]
  const series = [
    { sun: true, pts: mk(true) },
    { sun: false, pts: mk(false) },
  ]

  return (
    <svg
      className="trend"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="近六次趋势图"
    >
      {dim === 'wpm' && band && (
        <rect
          className="band"
          x={P.l}
          y={y(band[1])}
          width={W - P.l - P.r}
          height={Math.max(0, y(band[0]) - y(band[1]))}
        >
          <title>{`舒适区 ${band[0]}–${band[1]}`}</title>
        </rect>
      )}
      {ticks.map((v) => (
        <g key={v}>
          <line className="grid" x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} />
          <text className="tick" x={P.l - 6} y={y(v) + 3} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {rows.map((r, i) =>
        i % 2 === 0 ? (
          <text key={i} className="tick" x={x(i)} y={H - 6} textAnchor="middle">
            {r.d}
          </text>
        ) : null,
      )}
      {series.map((s) =>
        s.pts.length >= 2 ? (
          <polyline
            key={s.sun ? 'l' : 'd'}
            className={s.sun ? 'ln-l' : 'ln-d'}
            points={s.pts.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')}
          />
        ) : null,
      )}
      {series.map((s) =>
        s.pts.map((p) => (
          <circle
            key={(s.sun ? 'l' : 'd') + p.i}
            className={s.sun ? 'dt-l' : 'dt-d'}
            cx={x(p.i)}
            cy={y(p.v)}
            r={4.5}
          >
            <title>{`${p.r.d} · ${p.v}${dim === 'comp' ? '%' : dim === 'sec' ? ' 秒' : ''}`}</title>
          </circle>
        )),
      )}
      {series.map((s) => {
        const last = s.pts[s.pts.length - 1]
        return last ? (
          <text
            key={'n' + (s.sun ? 'l' : 'd')}
            className="num"
            x={x(last.i) + 8}
            y={y(last.v) + 4}
          >
            {last.v}
            {dim === 'comp' ? '%' : ''}
          </text>
        ) : null
      })}
    </svg>
  )
}

export function SixSessions({
  sessions,
  books,
}: {
  sessions: SessionRec[]
  books: Book[]
}) {
  const navigate = useNavigate()
  const [dim, setDim] = useState<DimKey>('wpm')
  const cjkOf = (id: string) => books.find((b) => b.id === id)?.cjk ?? true
  const six = sessions.slice(0, 6)
  // The records entry sits next to the heading (the top-bar tab yields to reading)
  const head = (
    <div className="sect-h">
      <h3>近六次测定</h3>
      <button
        type="button"
        className="more-link"
        onClick={() => void navigate({ to: '/manage' })}
      >
        全部记录 ›
      </button>
    </div>
  )
  if (!six.length) {
    return (
      <section className="vc-sect">
        {head}
        <div className="sub">
          还没有训练记录——完成第一次训练后，这里会出现测定表与趋势。
        </div>
      </section>
    )
  }
  const chrono: Row[] = [...six].reverse().map((r) => ({
    d: fmtDay(r.finished_at),
    sun: r.theme_mode !== 'dark',
    wpm: r.wpm,
    comp: r.comp ?? null,
    sec: Math.round(r.duration_ms / 1000),
    cjk: cjkOf(r.book_id),
  }))

  return (
    <section className="vc-sect">
      {head}
      <table className="tb">
        <thead>
          <tr>
            <th>日期</th>
            <th>主题</th>
            <th>模式</th>
            <th className="num">速度</th>
            <th>区间位置</th>
            <th className="num">理解</th>
            <th className="num">用时</th>
            <th>判定</th>
          </tr>
        </thead>
        <tbody>
          {six.map((r) => {
            const cjk = cjkOf(r.book_id)
            const j = judge(r.wpm, cjk)
            return (
              <tr key={r.id}>
                <td className="mono">{fmtDay(r.finished_at)}</td>
                <td>
                  <span
                    className={`tdot ${r.theme_mode === 'dark' ? 'moon' : 'sun'}`}
                  >
                    <i>{r.theme_mode === 'dark' ? '☾' : '☀'}</i>
                    {r.theme_mode === 'dark' ? '暗' : '亮'}
                  </span>
                </td>
                <td>{MODES[r.mode].name}</td>
                <td className="mono">{r.wpm}</td>
                <td>
                  <RangeBar wpm={r.wpm} cjk={cjk} />
                </td>
                <td className="mono">{r.comp != null ? `${r.comp}%` : '—'}</td>
                <td className="mono">{fmtTime(r.duration_ms)}</td>
                <td className={`jd ${j}`}>{JUDGE_LABEL[j]}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="dimsrow">
        <div className="dims" role="group" aria-label="趋势维度">
          {DIMS.map((d) => (
            <button
              type="button"
              key={d.key}
              className={dim === d.key ? 'on' : ''}
              aria-pressed={dim === d.key}
              onClick={() => setDim(d.key)}
            >
              {d.label}
            </button>
          ))}
        </div>
        <span className="legend" aria-hidden="true">
          ☀ 亮 (实线) · ☾ 暗 (虚线)
        </span>
      </div>
      <TrendChart rows={chrono} dim={dim} />
      <p className="note">舒适区 中 300–500 / 英 200–400 · 判定按各自区间</p>
    </section>
  )
}
