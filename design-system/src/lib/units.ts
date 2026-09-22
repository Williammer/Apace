// Dual-script tokenization — unit: latin word = 1, CJK char = 1, punctuation/whitespace = 0 (display-attached)
// Prototype-verified behavior (spec baseline): full-width punctuation is an independent 0-unit token and never swallows the following CJK char

export interface Unit {
  s: string
  u: 0 | 1
  latin: boolean
}

const URE = /([A-Za-z0-9'’-]+)|([⺀-鿿豈-﫿぀-ヿ가-힯])|([^\s])|(\s+)/g

export function toUnits(text: string): Unit[] {
  const out: Unit[] = []
  URE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = URE.exec(text))) {
    if (m[1]) out.push({ s: m[1], u: 1, latin: true })
    else if (m[2]) out.push({ s: m[2], u: 1, latin: false })
    else if (m[3]) out.push({ s: m[3], u: 0, latin: /[A-Za-z]/.test(m[3]) })
    else out.push({ s: ' ', u: 0, latin: false })
  }
  return out
}

export function unitLen(s: string): number {
  let n = 0
  for (const t of toUnits(s)) n += t.u
  return n
}

// Net new units between two char offsets for a timed reading session: only forward
// movement counts (scrolling back to re-read adds nothing; position-based measurement
// can't see re-reads), so a session that ends at or behind its start reads as zero
export function deltaUnits(
  text: string,
  fromChar: number,
  toChar: number,
): number {
  return toChar <= fromChar ? 0 : unitLen(text.slice(fromChar, toChar))
}

// Unit offset of paragraph `para` — the TOC anchor space is the /\n+/ paragraph split (same as Reader's paras),
// and whitespace carries 0 units, so the sum equals the whole-text unit prefix at that paragraph
export function paraUnitOffset(text: string, para: number): number {
  const ps = text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  let n = 0
  for (let i = 0; i < para && i < ps.length; i++) n += unitLen(ps[i])
  return n
}

// Pure: resolve a training start offset — chapter anchor wins, then saved progress, then from the start
export function startOffset(
  text: string,
  toc: { t: string; para: number }[] | undefined,
  chapIdx: number | null,
  useCont: boolean,
  saved?: number,
): number | undefined {
  const chap = chapIdx != null ? toc?.[chapIdx] : undefined
  if (chap) return paraUnitOffset(text, chap.para)
  if (useCont) return saved
  return undefined
}

// Worst page-line count across fixed-size step windows: each step wraps to ceil(units / charsPerLine) lines.
// Blackout fits its font against this worst case so every page renders at the same size
export function worstPageLines(
  units: number[],
  charsPerLine: number,
  page: number,
): number {
  const cpl = Math.max(1, charsPerLine)
  let worst = 1
  for (let i = 0; i < units.length; i += page) {
    let lines = 0
    for (let j = i; j < Math.min(i + page, units.length); j++)
      lines += Math.max(1, Math.ceil(units[j] / cpl))
    worst = Math.max(worst, lines)
  }
  return worst
}

export interface Chunk {
  s: string
  u: number
}

// A flash-mode "line": packed within one paragraph up to target units, never glued across paragraphs (user rule: paragraph boundaries must survive)
export function lineify(text: string, target: number): Chunk[] {
  const out: Chunk[] = []
  for (const p of text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    out.push(...chunkify(toUnits(p), target))
  }
  return out
}

// Packs the unit stream into display chunks of target units (shared by RSVP chunks / flash lines)
export function chunkify(units: Unit[], target: number): Chunk[] {
  target = Math.max(1, target | 0)
  const chunks: Chunk[] = []
  let parts: string[] = []
  let u = 0
  const flush = () => {
    if (!parts.length) return
    chunks.push({ s: parts.join('').replace(/\s+/g, ' ').trim(), u })
    parts = []
    u = 0
  }
  for (const t of units) {
    parts.push(t.s)
    u += t.u
    if (u >= target) flush()
  }
  flush()
  return chunks.filter((c) => c.s)
}

// Blackout "paragraph": prefer natural paragraphs; split overlong ones at sentence ends, ~<=140 units
export function blockify(text: string): string[] {
  const paras = text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)
  const blocks: string[] = []
  for (const p of paras) {
    if (unitLen(p) <= 140) {
      blocks.push(p)
      continue
    }
    const sents = p.match(/[^。！？.!?\n]+[。！？.!?]*\s*/g) || [p]
    let acc = ''
    for (const s of sents) {
      if (acc && unitLen(acc) + unitLen(s) > 140) {
        blocks.push(acc.trim())
        acc = s
      } else acc += s
    }
    if (acc.trim()) blocks.push(acc.trim())
  }
  return blocks
}

// Width estimate (em): CJK ~= 1em, others ~= 0.5em — only used to decide "is this paragraph a single line"; err narrow
export function emWidth(s: string): number {
  let w = 0
  for (const ch of s) w += /[⺀-鿿豈-﫿぀-ヿ가-힯]/.test(ch) ? 1 : 0.5
  return w
}

// Blackout step merging: a single-line paragraph shares a step with the next one —
// per-line pacing already bills each line, this is about page density: two lone
// one-liners read as one grouped beat instead of two flips a line apart.
// Joined with \n\n to keep the boundary: the renderer splits back into separate <p>,
// original text stays intact, the done band covers the whole group (blkLines counts
// both visual lines)
export function mergeThin(blocks: string[], cpl: number): string[] {
  if (cpl <= 0) return blocks
  const out: string[] = []
  for (let i = 0; i < blocks.length; i++) {
    if (i + 1 < blocks.length && emWidth(blocks[i]) <= cpl) {
      out.push(`${blocks[i]}\n\n${blocks[i + 1]}`)
      i++
    } else out.push(blocks[i])
  }
  return out
}

export function cjkRatio(text: string): number {
  const s = text.slice(0, 2000)
  const cjk = (s.match(/[⺀-鿿豈-﫿぀-ヿ가-힯]/g) || []).length
  return cjk / Math.max(1, s.replace(/\s/g, '').length)
}
