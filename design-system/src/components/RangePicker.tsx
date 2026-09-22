import { useState } from 'react'
import { Button } from './Button'
import { Select } from './Select'
import { StepRow } from './StepRow'

// Training-scope picker: one component, three parallel ways to say the same range
// (specs/research/training-range-for-apace.md). 章节 anchors on the book's TOC;
// 页数/时长 express a budget from the start point. All three produce paragraph
// indexes {from, to} — pages/minutes are DERIVED estimates, never the coordinate.
export interface RangeChapter {
  label: string
  para: number // first paragraph of the chapter (toc.para space)
}
export interface Range {
  from: number
  to: number
}

const MIN_CHIPS = [5, 10, 15, 20, 30]

// End paragraph covering ~units starting at from (mirrors lib/range.endParaForUnits;
// kept local so the DS component stays host-agnostic)
function endForUnits(cum: number[], from: number, units: number): number {
  const target = cum[from] + Math.max(1, units)
  let to = from
  for (let i = from + 1; i < cum.length - 1; i++) {
    if (cum[i] >= target) break
    to = i
  }
  return to
}

// Last paragraph before the next chapter anchor past from
function chapterEnd(
  chapters: RangeChapter[],
  from: number,
  last: number,
): number {
  const next = chapters.find((c) => c.para > from)
  return next ? Math.max(from, next.para - 1) : last
}

export function RangePicker({
  chapters,
  cum,
  currentPara,
  wpm,
  unitsPerPage,
  value,
  onValue,
}: {
  /** chapter anchors; fewer than 2 leaves the 章节 mode present but disabled */
  chapters?: RangeChapter[]
  /** cumulative units at each paragraph start (length = paragraph count + 1) */
  cum: number[]
  /** paragraph the reader currently sits on (undefined = no position yet) */
  currentPara?: number
  /** estimate basis: measured 字/分 (or 词/分) for the minute conversion */
  wpm: number
  /** units per viewport page, host-measured for the page display */
  unitsPerPage: number
  value: Range
  onValue: (r: Range) => void
}) {
  const last = cum.length - 2
  const usable = (chapters?.length ?? 0) >= 2
  const [mode, setMode] = useState<'chap' | 'page' | 'time'>(
    usable ? 'chap' : 'time',
  )
  const [endSel, setEndSel] = useState<0 | 1 | 2>(0) // 本章末 / 下章末 / 书末
  const [pages, setPages] = useState(10)
  const [minutes, setMinutes] = useState(10)

  // Entering a mode re-anchors the value from THAT mode's own parameters — each
  // mode's controls are authoritative on entry, so pressed chips can't lie about
  // a range another mode just reshaped
  function switchMode(m: 'chap' | 'page' | 'time') {
    setMode(m)
    const from = value.from
    if (m === 'chap' && usable) {
      setEndSel(0)
      onValue({ from, to: chapterEnd(chapters!, from, last) })
    } else if (m === 'page') {
      onValue({ from, to: endForUnits(cum, from, pages * unitsPerPage) })
    } else {
      onValue({ from, to: endForUnits(cum, from, minutes * wpm) })
    }
  }

  const units =
    (cum[value.to + 1] ?? cum[cum.length - 1]) - (cum[value.from] ?? 0)
  const est = {
    units,
    pages: Math.max(1, Math.round(units / Math.max(1, unitsPerPage))),
    mins: Math.max(1, Math.round(units / Math.max(1, wpm))),
  }
  const total = cum[cum.length - 1] || 1

  // Chapter mode: pick the start chapter; the end rides the three chips
  function pickChapter(idx: number) {
    const c = chapters![idx]!
    setEndSel(0)
    onValue({
      from: Math.min(c.para, last),
      to: chapterEnd(chapters!, c.para, last),
    })
  }
  function pickChapterEnd(sel: 0 | 1 | 2) {
    setEndSel(sel)
    const from = value.from
    const next = chapters!.find((c) => c.para > from)
    const after = next ? chapters!.find((c) => c.para > next.para) : undefined
    onValue({
      from,
      to:
        sel === 0
          ? chapterEnd(chapters!, from, last)
          : sel === 1
            ? after
              ? after.para - 1
              : last
            : last,
    })
  }
  // Budget modes: start point + a units budget; pages/minutes just express the budget
  function pickStart(from: number) {
    onValue({
      from,
      to: endForUnits(
        cum,
        from,
        mode === 'page' ? pages * unitsPerPage : minutes * wpm,
      ),
    })
  }

  return (
    <div className="rp-root">
      {/* Mode switch as the quiet Button family (same composition as the theme
          picker's 明暗 control); 章节 stays visible but disabled without a TOC,
          and the reason is stated right here — not behind a mode it can't enter */}
      <div className="rp-mode" role="group" aria-label="选范围方式">
        {(
          [
            ['chap', '按章节'],
            ['page', '按页数'],
            ['time', '按时长'],
          ] as const
        ).map(([m, label]) => (
          <Button
            key={m}
            disabled={m === 'chap' && !usable}
            active={mode === m}
            onClick={() => switchMode(m)}
          >
            {label}
          </Button>
        ))}
      </div>
      {!usable && (
        <p className="rp-note">
          本书没有目录锚点，按章节选范围不可用——请用页数或时长。
        </p>
      )}

      {mode === 'chap' && usable && (
        <>
          <div className="rp-row">
            <span className="rp-lab">起章</span>
            <Select
              ariaLabel="起始章节"
              value={String(
                Math.max(
                  0,
                  (chapters ?? []).findIndex((c) => c.para >= value.from),
                ),
              )}
              onValue={(v) => pickChapter(Number(v))}
              options={(chapters ?? []).map((c, i) => ({
                value: String(i),
                label: c.label,
              }))}
            />
          </div>
          <div className="rp-row">
            <span className="rp-lab">读到</span>
            <div className="rp-chips">
              {(['本章末', '下章末', '书末'] as const).map((t, i) => (
                <button
                  key={t}
                  type="button"
                  className="rp-chip"
                  aria-pressed={endSel === i}
                  onClick={() => pickChapterEnd(i as 0 | 1 | 2)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {mode === 'page' && (
        <>
          <StepRow
            label="训练页数（视口页）"
            min={1}
            max={60}
            step={1}
            value={pages}
            onSet={(v) => {
              setPages(v)
              onValue({
                from: value.from,
                to: endForUnits(cum, value.from, v * unitsPerPage),
              })
            }}
          />
          <StartChips
            currentPara={currentPara}
            from={value.from}
            onPick={pickStart}
          />
          <p className="rp-note">
            页随字号与页宽变化，仅作估算——范围仍按段落锚定。
          </p>
        </>
      )}

      {mode === 'time' && (
        <>
          <div className="rp-row">
            <span className="rp-lab">时长</span>
            <div className="rp-chips">
              {MIN_CHIPS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className="rp-chip"
                  aria-pressed={minutes === m}
                  onClick={() => {
                    setMinutes(m)
                    onValue({
                      from: value.from,
                      to: endForUnits(cum, value.from, m * wpm),
                    })
                  }}
                >
                  {m} 分钟
                </button>
              ))}
            </div>
          </div>
          <StartChips
            currentPara={currentPara}
            onPick={pickStart}
            from={value.from}
          />
          <p className="rp-note">
            按你的近期实测速度折算（约），到点即收束到最近的段尾。
          </p>
        </>
      )}

      <div
        className="rp-map"
        role="img"
        aria-label={`范围约 ${est.units} ${'字'}，约 ${est.pages} 页，约 ${est.mins} 分钟`}
      >
        <i
          className="span"
          style={{
            left: `${((cum[value.from] ?? 0) / total) * 100}%`,
            right: `${100 - ((cum[value.to + 1] ?? total) / total) * 100}%`,
          }}
        />
        {currentPara != null && (
          <i
            className="here"
            style={{ left: `${((cum[currentPara] ?? 0) / total) * 100}%` }}
          />
        )}
      </div>
      <p className="rp-stats mono">
        ≈{est.units.toLocaleString()} 字 · ≈{est.pages} 页 · ≈{est.mins} 分钟
      </p>
    </div>
  )
}

function StartChips({
  currentPara,
  from,
  onPick,
}: {
  currentPara?: number
  from: number
  onPick: (from: number) => void
}) {
  if (currentPara == null || currentPara <= 0) return null
  return (
    <div className="rp-row">
      <span className="rp-lab">起点</span>
      <div className="rp-chips">
        <button
          type="button"
          className="rp-chip"
          aria-pressed={from === 0}
          onClick={() => onPick(0)}
        >
          书首
        </button>
        <button
          type="button"
          className="rp-chip"
          aria-pressed={from === currentPara}
          onClick={() => onPick(currentPara)}
        >
          当前阅读处
        </button>
      </div>
    </div>
  )
}
