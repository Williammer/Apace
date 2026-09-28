import {
  blockify,
  chunkify,
  lineify,
  mergeThin,
  toUnits,
  unitLen,
} from './units'
import { loadCfg, type Cfg, type Mode } from './cfg'
import { blkStepMs } from '@apace/ds'

export interface Step {
  s: string
  u: number
}
export type SessionState = 'idle' | 'running' | 'paused' | 'done'

// ---- Pure-function core (testable): step construction / advance / timing / offset mapping ----

// cpl: blackout line capacity in em widths; > 0 enables one-liner merging (mergeThin)
export function buildSteps(text: string, cfg: Cfg, cpl = 0): Step[] {
  if (cfg.mode === 'blackout') {
    const blocks = mergeThin(blockify(text), cpl)
    return blocks.map((s) => ({ s, u: unitLen(s) }))
  }
  if (cfg.mode === 'flash') return lineify(text, cfg.perLine)
  return chunkify(toUnits(text), cfg.chunk)
}

// Flash mode: the whole visible group flips at once (spec baseline: jump = lines)
export function nextIdx(mode: Mode, idx: number, lines: number): number {
  return mode === 'flash' ? idx + Math.max(1, lines) : idx + 1
}

// cpl: blackout line capacity — the stay window is display lines × secPerLineBlk
// (blkStepMs is the single timebase the stage guide and pointer also pace off)
export function stepDelayMs(step: Step, cfg: Cfg, cpl = 0): number {
  if (cfg.mode === 'rsvp')
    return Math.max(40, (60000 / cfg.wpm) * Math.max(1, step.u))
  if (cfg.mode === 'flash')
    return cfg.secPerLine * 1000 * Math.max(1, cfg.lines)
  return blkStepMs(step.s, cfg.secPerLineBlk, cpl)
}

// Largest i with prefix[i] <= offset over the prefix sums — maps the unit offset (cross-config invariant) back to step space
export function idxForOffset(prefix: number[], offset: number): number {
  let lo = 0
  let hi = prefix.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (prefix[mid] <= offset) lo = mid
    else hi = mid - 1
  }
  return lo
}

// ---- Session state machine (module-level singleton, survives route changes) ----

export class Session {
  book: { id: string; title: string; text: string; cjk: boolean } | null = null
  cfg: Cfg
  mode: Mode = 'rsvp'
  cpl = 0 // blackout line capacity: reused on restart so merging survives a re-run
  steps: Step[] = []
  prefix: number[] = [0]
  idx = 0
  elapsed = 0
  // Units actually read this run: tick crossings count in every mode, plus manual
  // forward advance in blackout (that arrow is the designed reading interaction);
  // rsvp/flash skips are fast-forward navigation and count nothing. Records are
  // built from this, not totalUnits, so start position and skips can't inflate them.
  consumed = 0
  // High-water unit offset of manual-advance credit: a range crossed by skip is
  // credited once, never again (arrow mash / key repeat must not mint units)
  private skipHW = 0
  state: SessionState = 'idle'
  private timer: ReturnType<typeof setTimeout> | null = null
  private last = 0
  private stepAt = 0 // performance.now() when the current step began
  private stepAcc = 0 // step-elapsed accumulated across pauses
  private subs = new Set<() => void>()

  constructor(cfg: Cfg) {
    this.cfg = cfg
  }

  subscribe(fn: () => void): () => void {
    this.subs.add(fn)
    fn()
    return () => {
      this.subs.delete(fn)
    }
  }
  private emit(): void {
    for (const f of this.subs) f()
  }

  totalUnits(): number {
    return this.prefix[this.prefix.length - 1] || 0
  }
  unitOffset(): number {
    return this.prefix[Math.min(this.idx, this.steps.length)]
  }
  // Elapsed time within the current step, pause-aware — drives the blackout word-by-word guide
  stepElapsed(): number {
    return (
      this.stepAcc +
      (this.state === 'running' ? performance.now() - this.stepAt : 0)
    )
  }
  private startStepClock(): void {
    this.stepAt = performance.now()
    this.stepAcc = 0
  }
  progress(): number {
    return this.steps.length ? this.idx / this.steps.length : 0
  }

  prepare(book: Session['book'], cfg: Cfg, cpl = this.cpl): void {
    this.stopTimer()
    this.book = book
    this.cfg = cfg
    this.mode = cfg.mode
    this.cpl = cpl
    this.idx = 0
    this.elapsed = 0
    this.consumed = 0
    this.skipHW = 0
    this.state = 'idle'
    this.steps = book ? buildSteps(book.text, cfg, cpl) : []
    this.prefix = [0]
    for (const st of this.steps)
      this.prefix.push(this.prefix[this.prefix.length - 1] + st.u)
    this.emit()
  }

  seek(offset: number): void {
    this.idx = idxForOffset(this.prefix, offset)
    this.emit()
  }

  begin(): void {
    if (!this.steps.length) return
    this.stopTimer()
    this.state = 'running'
    this.last = performance.now()
    this.startStepClock()
    this.schedule()
    this.emit()
  }

  toggle(): void {
    if (this.state === 'running') this.pause()
    else if (this.state === 'paused') this.resume()
    else if (this.state !== 'done') this.begin()
  }

  pause(): void {
    if (this.state !== 'running') return
    this.elapsed += performance.now() - this.last
    this.stepAcc += performance.now() - this.stepAt
    this.stopTimer()
    this.state = 'paused'
    this.emit()
  }

  resume(): void {
    if (this.state !== 'paused') return
    this.state = 'running'
    this.last = performance.now()
    this.stepAt = performance.now()
    // Only the step's REMAINING time is scheduled: stepElapsed continues from the
    // paused value, and the guide (which paces off it) must land on the same flip
    const step = this.steps[this.idx]
    this.schedule(
      step
        ? Math.max(
            0,
            stepDelayMs(step, this.cfg, this.cpl) - this.stepElapsed(),
          )
        : 0,
    )
    this.emit()
  }

  restart(book: Session['book'], cfg: Cfg): void {
    this.prepare(book, cfg)
    this.begin()
  }

  // Reconfigure while paused: rebuild steps anchored at the unit offset (safe under line-width/merge changes); keep elapsed time and read units, return to paused
  reconfig(cfg: Cfg, cpl = this.cpl): void {
    if (!this.book) return
    const off = this.unitOffset()
    const elapsed = this.elapsed
    const consumed = this.consumed
    const skipHW = this.skipHW
    this.prepare(this.book, cfg, cpl)
    this.elapsed = elapsed
    this.consumed = consumed
    this.skipHW = skipHW
    this.state = 'paused'
    this.seek(Math.min(off, this.totalUnits()))
    this.emit()
  }

  skip(n: number): void {
    if (!this.steps.length || this.state === 'done') return
    const from = this.idx
    this.idx = Math.max(0, Math.min(this.steps.length, this.idx + n))
    // Blackout manual advance reads the paragraph on screen; forward movement credits
    // it — including the advance that lands on the end (the last paragraph was read too).
    // High-water guard: a unit range crossed by arrows is credited once; going back
    // and forward again (or holding the key) adds nothing
    if (this.cfg.mode === 'blackout' && this.idx > from) {
      const u = this.prefix[this.idx]
      if (u > this.skipHW) {
        this.consumed += u - Math.max(this.skipHW, this.prefix[from])
        this.skipHW = u
      }
    }
    if (this.idx >= this.steps.length) {
      this.finish()
      return
    }
    if (this.state === 'running') {
      // the wall time since the last tick/pause belongs to this session too —
      // resetting `last` without banking it zeroed manual-advance sessions
      // (measured: 136 units / 0 ms / wpm 8160 from the floor)
      this.elapsed += performance.now() - this.last
      this.last = performance.now()
      this.stopTimer()
      this.startStepClock()
      this.schedule()
    }
    this.emit()
  }

  finish(): void {
    if (this.state === 'done') return
    if (this.state === 'running') {
      // close the running window: a finish straight off manual advance (or any
      // path that never ticked) must still carry its wall time
      this.elapsed += performance.now() - this.last
      this.last = performance.now()
    }
    this.stopTimer()
    this.idx = this.steps.length
    this.state = 'done'
    this.emit()
  }

  private stopTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
  private schedule(delayMs?: number): void {
    this.timer = setTimeout(
      () => this.tick(),
      delayMs ?? stepDelayMs(this.steps[this.idx], this.cfg, this.cpl),
    )
  }
  private tick(): void {
    const now = performance.now()
    this.elapsed += now - this.last
    this.last = now
    this.startStepClock()
    const next = Math.min(
      nextIdx(this.mode, this.idx, this.cfg.lines),
      this.steps.length,
    )
    this.consumed += this.prefix[next] - this.prefix[this.idx]
    this.idx = next
    if (this.idx >= this.steps.length) this.finish()
    else this.schedule()
    this.emit()
  }
}

export const session = new Session(loadCfg())
