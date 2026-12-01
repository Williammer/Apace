import { useState } from 'react'
import { Button } from './Button'
import { Table, type TableColumn } from './Table'
import { Chart, type ChartSeries } from './Chart'
import { bandFor, judge, JUDGE_LABEL } from '../lib/analysis'

// Last six sessions (app copy, DS-decoupled): measurements table + a dual-series trend chart
// with switchable dimensions. Records navigation lives with the app via `onAllRecords`.
// Series are distinguished by marks, not a second hue: light = solid line + filled dots, dark = dashed line + hollow dots

// Structural slices of the app's db records — SessionStats only reads these fields
export interface StatsSession {
  id: string
  book_id: string
  mode: string
  wpm: number
  comp?: number | null
  duration_ms: number
  finished_at: number
  theme_mode?: string | null
}
export interface StatsBook {
  id: string
  cjk: boolean
}

const MODE_NAME: Record<string, string> = {
  rsvp: '逐词快闪',
  flash: '行组闪视',
  blackout: '整段涂黑',
  read: '伴读',
}

function fmtTime(ms: number): string {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const fmtDay = (ms: number) => {
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

// Zone bar: the book's comfort band + current speed point on a 0–800 domain
function RangeBar({ wpm, cjk }: { wpm: number; cjk: boolean }) {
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

// The fixed ladders assume training ranges (wpm tops at 600); one fast session
// (1586 measured) left the point floating above every gridline. Extend the set
// with a rounded top tick — always inside Chart's own hi = max * 1.12, so the
// shown-filter keeps it.
function ticksWithTop(dim: DimKey, series: ChartSeries[]): readonly number[] {
  const vs = series.flatMap((s) => s.points.map((p) => p.v))
  if (!vs.length) return TICKS[dim]
  const maxV = Math.max(...vs)
  if (maxV <= 0) return TICKS[dim]
  const step = Math.pow(10, Math.floor(Math.log10(maxV / 10)))
  const top = Math.ceil(maxV / step) * step
  return top > (TICKS[dim][TICKS[dim].length - 1] ?? 0)
    ? [...TICKS[dim], top]
    : TICKS[dim]
}

// The trend chart's domain shaping: rows -> dual series (light solid / dark dashed),
// unit formatting per dimension. Geometry lives in Chart.
function seriesFor(rows: Row[], dim: DimKey): ChartSeries[] {
  const val = (r: Row): number | null =>
    dim === 'wpm' ? r.wpm : dim === 'comp' ? r.comp : r.sec
  // dot titles carry units; the trailing label only marks percent (speeds read bare)
  const tSfx = dim === 'comp' ? '%' : dim === 'sec' ? ' 秒' : ''
  const lSfx = dim === 'comp' ? '%' : ''
  const mk = (sun: boolean) =>
    rows
      .map((r, i) => ({ i, v: val(r), r }))
      .filter(
        (p): p is { i: number; v: number; r: Row } =>
          p.v != null && p.r.sun === sun,
      )
      .map((p) => ({
        i: p.i,
        v: p.v,
        title: `${p.r.d} · ${p.v}${tSfx}`,
        label: `${p.v}${lSfx}`,
      }))
  return [
    { key: 'l', points: mk(true) },
    { key: 'd', dashed: true, points: mk(false) },
  ]
}

export function SessionStats({
  sessions,
  books,
  onAllRecords,
}: {
  sessions: StatsSession[]
  books: StatsBook[]
  onAllRecords?: () => void
}) {
  const [dim, setDim] = useState<DimKey>('wpm')
  const cjkOf = (id: string) => books.find((b) => b.id === id)?.cjk ?? true
  const six = sessions.slice(0, 6)
  // The records entry sits next to the heading (the top-bar tab yields to reading)
  const head = (
    <div className="sect-h">
      <h3>近六次测定</h3>
      {onAllRecords && (
        <Button variant="link" onClick={onAllRecords}>
          全部记录 ›
        </Button>
      )}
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
  // The comfort band applies when every row is Chinese and the dim is speed
  const bandPair =
    dim === 'wpm' && chrono.every((r) => r.cjk) ? bandFor(true) : null

  const columns: TableColumn<StatsSession>[] = [
    { key: 'd', head: '日期', mono: true, cell: (r) => fmtDay(r.finished_at) },
    {
      key: 'thm',
      head: '主题',
      cell: (r) => (
        <span className={`tdot ${r.theme_mode === 'dark' ? 'moon' : 'sun'}`}>
          <i>{r.theme_mode === 'dark' ? '☾' : '☀'}</i>
          {r.theme_mode === 'dark' ? '暗' : '亮'}
        </span>
      ),
    },
    { key: 'mode', head: '模式', cell: (r) => MODE_NAME[r.mode] ?? r.mode },
    { key: 'wpm', head: '速度', num: true, mono: true, cell: (r) => r.wpm },
    {
      key: 'band',
      head: '区间位置',
      cell: (r) => <RangeBar wpm={r.wpm} cjk={cjkOf(r.book_id)} />,
    },
    {
      key: 'comp',
      head: '理解',
      num: true,
      mono: true,
      cell: (r) => (r.comp != null ? `${r.comp}%` : '—'),
    },
    {
      key: 't',
      head: '用时',
      num: true,
      mono: true,
      cell: (r) => fmtTime(r.duration_ms),
    },
    {
      key: 'jd',
      head: '判定',
      cell: (r) => {
        const j = judge(r.wpm, cjkOf(r.book_id))
        return <span className={`jd ${j}`}>{JUDGE_LABEL[j]}</span>
      },
    },
  ]

  const series = seriesFor(chrono, dim)

  return (
    <section className="vc-sect">
      {head}
      <Table columns={columns} rows={six} rowKey={(r) => r.id} />
      {/* Dimension switcher as the quiet Button family: aria-pressed toggles with
          band fill — the tab variant's aria-current="page" would be wrong here */}
      <div className="dimsrow" role="group" aria-label="趋势维度">
        {DIMS.map((d) => (
          <Button
            key={d.key}
            active={dim === d.key}
            onClick={() => setDim(d.key)}
          >
            {d.label}
          </Button>
        ))}
        <span className="legend" aria-hidden="true">
          ☀ 亮 (实线) · ☾ 暗 (虚线)
        </span>
      </div>
      <Chart
        categories={chrono.map((r) => r.d)}
        series={series}
        ticks={ticksWithTop(dim, series)}
        band={
          bandPair
            ? {
                lo: bandPair[0],
                hi: bandPair[1],
                title: `舒适区 ${bandPair[0]}–${bandPair[1]}`,
              }
            : undefined
        }
        padLow={dim === 'wpm'}
        ariaLabel="近六次趋势图"
      />
      <p className="note">舒适区 中 300–500 / 英 200–400 · 判定按各自区间</p>
    </section>
  )
}
