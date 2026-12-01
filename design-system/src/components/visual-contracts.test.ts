import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Visual-contract tests: parse tokens.css + components.css and assert the RESOLVED
 * styles the eye actually sees. These exist because behavior-only tests let real
 * visual regressions ship (star states too close, slider thumb offset, CSS blocks
 * silently lost in extraction).
 */

const cssDir = join(__dirname, '..')
const tokens = readFileSync(join(cssDir, 'tokens.css'), 'utf8')
const comps = readFileSync(join(cssDir, 'components.css'), 'utf8')

// ---- tiny CSS resolver: var() + color-mix(in srgb, A p%, B) + #hex ----
function tokenVars(): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const m of tokens.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
    vars[m[1]] = m[2].trim()
  return vars
}
function hex2rgb(h: string): [number, number, number] {
  h = h.trim().replace('#', '')
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function resolveColor(raw: string, vars = tokenVars()): string {
  let c = raw.trim()
  c = c.replace(/var\((--[\w-]+)\)/g, (_, v) => vars[v] ?? '')
  const mix = c.match(
    /color-mix\(in srgb,\s*([^ ]+?)\s+(\d+(?:\.\d+)?)%,\s*(.+?)\)/,
  )
  if (mix) {
    const p = parseFloat(mix[2]) / 100
    const a = hex2rgb(resolveColor(mix[1], vars))
    const b = hex2rgb(resolveColor(mix[3], vars))
    const out = a.map((v, i) => Math.round(v * p + b[i] * (1 - p)))
    return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`
  }
  return c
}
function luminance(hex: string): number {
  const [r, g, b] = hex2rgb(hex).map((v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string): number {
  const l1 = luminance(a)
  const l2 = luminance(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}
// Is the char before index `i` a rule/comment boundary (} or the / of */) or file start?
function atBoundary(css: string, i: number): boolean {
  let k = i - 1
  while (k >= 0 && /\s/.test(css[k])) k--
  const prev = k >= 0 ? css[k] : '^'
  return prev === '}' || prev === '/' || prev === '^'
}

// The body of a braced block, comments stripped
function blockBody(css: string, brace: number): string | null {
  let depth = 0
  for (let j = brace; j < css.length; j++) {
    if (css[j] === '{') depth++
    if (css[j] === '}') {
      depth--
      if (depth === 0)
        return css.slice(brace + 1, j).replace(/\/\*[\s\S]*?\*\//g, '')
    }
  }
  return null
}

function rule(selector: string, css = comps): string | null {
  // CSS cascade: the LAST rule whose selector is EXACTLY this one wins
  // (boundary check so `.ds-stars button` never matches `.ds-stars button.on`).
  const needle = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`${needle}\\s*\\{`, 'g')
  let m: RegExpExecArray | null
  let lastStart = -1
  while ((m = re.exec(css))) {
    if (atBoundary(css, m.index)) lastStart = m.index
  }
  if (lastStart < 0) return null
  return blockBody(css, css.indexOf('{', lastStart))
}

function decl(selector: string, prop: string): string | null {
  const body = rule(selector)
  if (!body) return null
  const m = body.match(new RegExp(`${prop}\\s*:\\s*([^;]+);`))
  return m ? m[1].trim() : null
}

describe('visual contract: StarRating states', () => {
  it('selected vs unselected glyph colors differ by contrast >= 2.5', () => {
    const off = resolveColor(decl('.ds-stars button', 'color') ?? '')
    const on = resolveColor(decl('.ds-stars button.on', 'color') ?? '')
    expect(off).toMatch(/^#/)
    expect(on).toMatch(/^#/)
    const ratio = contrast(off, on)
    expect(ratio).toBeGreaterThanOrEqual(2.5)
  })
})

describe('visual contract: Slider thumb rides the track', () => {
  it('.ds-slider-thumb must NOT declare transform (Base UI inline translate owns centering — a CSS transform double-shifts the thumb off the track)', () => {
    const body = rule('.ds-slider-thumb')
    expect(body).not.toBeNull()
    expect(body).not.toMatch(/transform\s*:/)
    // vertical centering comes from top:50% + the inline translate
    expect(body).toMatch(/top:\s*50%/)
  })
})

describe('visual contract: Rail styles exist (app parity)', () => {
  it('.rail exists as fixed 56px column with serif 讀 mark', () => {
    // the fixed layout lives inside the 880px media block — search whole file
    const markRule = rule('.rail .mark')
    expect(markRule).not.toBeNull()
    expect(markRule).toMatch(/font-family:\s*var\(--serif\)/)
    expect(comps).toMatch(/\.rail\s*\{[^}]*position:\s*fixed/)
  })
})

describe('visual contract: Quiz styles exist (app parity)', () => {
  it('.qz-opts button rule is present with hover state', () => {
    expect(rule('.qz-opts button')).not.toBeNull()
    expect(rule('.qz-opts button:hover')).not.toBeNull()
  })
})

describe('visual contract: TopBar tabs match the acts-button family', () => {
  it('.toptabs button has border + radius + active fill (consistency with .vc-top .acts button)', () => {
    const tabs = rule('.toptabs button')
    expect(tabs).not.toBeNull()
    expect(tabs).toMatch(/border[^;]*var\(--hair-2\)/)
    expect(tabs).toMatch(/border-radius/)
    const active = rule(".toptabs button[aria-current='page']")
    expect(active).not.toBeNull()
    expect(active).toMatch(/background:\s*var\(--hue-band\)/)
  })
})

describe('visual contract: TopBar stays on one line', () => {
  it('.vc-top must not wrap (tabs+brand+acts share one baseline row)', () => {
    const body = rule('.vc-top')
    expect(body).not.toBeNull()
    expect(body).not.toMatch(/flex-wrap\s*:\s*wrap/)
  })
})

describe('visual contract: theme-picker sheet is clickable', () => {
  it('.tp-sheet stacks above the full-coverage dismiss button (z-index: 1)', () => {
    const body = rule('.tp-sheet')
    expect(body).not.toBeNull()
    expect(body).toMatch(/z-index:\s*1/)
  })
})

describe('visual contract: Reader column never overflows TOC inset', () => {
  it('.rplist caps inline page-width at 100% of its padded container', () => {
    const body = rule('.rplist')
    expect(body).not.toBeNull()
    expect(body).toMatch(/max-width:\s*100%/)
  })
})
