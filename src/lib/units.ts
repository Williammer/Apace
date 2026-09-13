// 双文字体系切分 —— 单位（unit）：拉丁词=1，CJK 字=1，标点/空白=0（附着显示）
// 原型已验证行为（spec 基线）：全角标点是独立 0 单位 token，绝不吞并后续汉字

export interface Unit { s: string; u: 0 | 1; latin: boolean }

const URE = /([A-Za-z0-9'’\-]+)|([⺀-鿿豈-﫿぀-ヿ가-힯])|([^\s])|(\s+)/g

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

export interface Chunk { s: string; u: number }

// 行闪视的"行"：段内按 target 单位打包，绝不跨段拼接（用户：段落划分不许被强行并进一行）
export function lineify(text: string, target: number): Chunk[] {
  const out: Chunk[] = []
  for (const p of text.split(/\n{2,}/).map(s => s.trim()).filter(Boolean)) {
    out.push(...chunkify(toUnits(p), target))
  }
  return out
}

// 把单位流按 target 单位数打包成显示块（RSVP 块 / 行闪视的"行"共用）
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
  return chunks.filter(c => c.s)
}

// 涂黑模式的"段"：优先自然段，超长按句末切，约 ≤140 单位
export function blockify(text: string): string[] {
  const paras = text.split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const blocks: string[] = []
  for (const p of paras) {
    if (unitLen(p) <= 140) { blocks.push(p); continue }
    const sents = p.match(/[^。！？.!?\n]+[。！？.!?]*\s*/g) || [p]
    let acc = ''
    for (const s of sents) {
      if (acc && unitLen(acc) + unitLen(s) > 140) { blocks.push(acc.trim()); acc = s }
      else acc += s
    }
    if (acc.trim()) blocks.push(acc.trim())
  }
  return blocks
}

// 估宽（em）：CJK≈1em、其余≈0.5em —— 只用来判「段是否只有一行」，宁窄勿宽
export function emWidth(s: string): number {
  let w = 0
  for (const ch of s) w += /[⺀-鿿豈-﫿぀-ヿ가-힯]/.test(ch) ? 1 : 0.5
  return w
}

// 涂黑并步：孤行段（一行放得下）与下一段组成同一步 —— 暴露节拍固定，单行段独占一拍太浪费
// 以 \n\n 连接保留段落边界：渲染层按 \n\n 拆回独立 <p>，原文行不粘连，涂黑色带整组一块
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
