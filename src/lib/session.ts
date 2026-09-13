import { blockify, chunkify, lineify, mergeThin, toUnits, unitLen } from './units'
import { loadCfg, type Cfg, type Mode } from './cfg'

export interface Step { s: string; u: number }
export type SessionState = 'idle' | 'running' | 'paused' | 'done'

// ---- 纯函数核心（可测）：步进构造 / 推进 / 时延 / 偏移映射 ----

// cpl：涂黑每行容量（em 宽），>0 时孤行段并入下一段（mergeThin）
export function buildSteps(text: string, cfg: Cfg, cpl = 0): Step[] {
  if (cfg.mode === 'blackout') {
    const blocks = mergeThin(blockify(text), cpl)
    return blocks.map(s => ({ s, u: unitLen(s) }))
  }
  if (cfg.mode === 'flash') return lineify(text, cfg.perLine)
  return chunkify(toUnits(text), cfg.chunk)
}

// 行组闪视：当前显示的整组一起切换（spec 基线：jump = lines）
export function nextIdx(mode: Mode, idx: number, lines: number): number {
  return mode === 'flash' ? idx + Math.max(1, lines) : idx + 1
}

export function stepDelayMs(step: Step, cfg: Cfg): number {
  if (cfg.mode === 'rsvp') return Math.max(40, (60000 / cfg.wpm) * Math.max(1, step.u))
  if (cfg.mode === 'flash') return cfg.secPerLine * 1000 * Math.max(1, cfg.lines)
  return cfg.exposure * 1000
}

// 前缀和中找最大 i 使 prefix[i] <= offset —— 单位偏移（跨配置不变量）映射回 step 空间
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

// ---- 会话状态机（模块级单例，跨路由存活） ----

export class Session {
  book: { id: string; title: string; text: string; cjk: boolean } | null = null
  cfg: Cfg
  mode: Mode = 'rsvp'
  cpl = 0        // 涂黑每行容量：restart 复用，并步不因再来一遍而丢失
  steps: Step[] = []
  prefix: number[] = [0]
  idx = 0
  elapsed = 0
  state: SessionState = 'idle'
  private timer: ReturnType<typeof setTimeout> | null = null
  private last = 0
  private subs = new Set<() => void>()

  constructor(cfg: Cfg) { this.cfg = cfg }

  subscribe(fn: () => void): () => void {
    this.subs.add(fn)
    fn()
    return () => { this.subs.delete(fn) }
  }
  private emit(): void { for (const f of this.subs) f() }

  totalUnits(): number { return this.prefix[this.prefix.length - 1] || 0 }
  unitOffset(): number { return this.prefix[Math.min(this.idx, this.steps.length)] }
  progress(): number { return this.steps.length ? this.idx / this.steps.length : 0 }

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
    for (const st of this.steps) this.prefix.push(this.prefix[this.prefix.length - 1] + st.u)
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
    this.stopTimer()
    this.state = 'paused'
    this.emit()
  }

  resume(): void {
    if (this.state !== 'paused') return
    this.state = 'running'
    this.last = performance.now()
    this.schedule()
    this.emit()
  }

  restart(book: Session['book'], cfg: Cfg): void {
    this.prepare(book, cfg)
    this.begin()
  }

  // 暂停中改配置：以单位偏移为锚重建步进（行宽/并步等结构变化安全），累计用时保留，状态回暂停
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
    if (this.idx >= this.steps.length) { this.finish(); return }
    if (this.state === 'running') { this.stopTimer(); this.last = performance.now(); this.schedule() }
    this.emit()
  }

  finish(): void {
    this.stopTimer()
    this.idx = this.steps.length
    this.state = 'done'
    this.emit()
  }

  private stopTimer(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null }
  }
  private schedule(): void {
    this.timer = setTimeout(() => this.tick(), stepDelayMs(this.steps[this.idx], this.cfg))
  }
  private tick(): void {
    const now = performance.now()
    this.elapsed += now - this.last
    this.last = now
    this.idx = nextIdx(this.mode, this.idx, this.cfg.lines)
    if (this.idx >= this.steps.length) this.finish()
    else this.schedule()
    this.emit()
  }
}

export const session = new Session(loadCfg())
