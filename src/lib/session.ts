import {
  blockify,
  chunkify,
  lineify,
  mergeThin,
  toUnits,
  unitLen,
} from './units'
import { loadCfg, type Cfg, type Mode } from './cfg'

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

export function stepDelayMs(step: Step, cfg: Cfg): number {
  if (cfg.mode === 'rsvp')
    return Math.max(40, (60000 / cfg.wpm) * Math.max(1, step.u))
  if (cfg.mode === 'flash')
    return cfg.secPerLine * 1000 * Math.max(1, cfg.lines)
  return cfg.exposure * 1000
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
    this.schedule()
    this.emit()
  }

  restart(book: Session['book'], cfg: Cfg): void {
    this.prepare(book, cfg)
    this.begin()
  }

  // Reconfigure while paused: rebuild steps anchored at the unit offset (safe under line-width/merge changes); keep elapsed time, return to paused
  reconfig(cfg: Cfg, cpl = this.cpl): void {
    if (!this.book) return
    const off = this.unitOffset()
    const elapsed = this.elapsed
    this.prepare(this.book, cfg, cpl)
    this.elapsed = elapsed
    this.state = 'paused'
    this.seek(Math.min(off, this.totalUnits()))
    this.emit()
  }

  skip(n: number): void {
    if (!this.steps.length) return
    this.idx = Math.max(0, Math.min(this.steps.length, this.idx + n))
    if (this.idx >= this.steps.length) {
      this.finish()
      return
    }
    if (this.state === 'running') {
      this.stopTimer()
      this.last = performance.now()
      this.startStepClock()
      this.schedule()
    }
    this.emit()
  }

  finish(): void {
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
  private schedule(): void {
    this.timer = setTimeout(
      () => this.tick(),
      stepDelayMs(this.steps[this.idx], this.cfg),
    )
  }
  private tick(): void {
    const now = performance.now()
    this.elapsed += now - this.last
    this.last = now
    this.startStepClock()
    this.idx = nextIdx(this.mode, this.idx, this.cfg.lines)
    if (this.idx >= this.steps.length) this.finish()
    else this.schedule()
    this.emit()
  }
}

export const session = new Session(loadCfg())
