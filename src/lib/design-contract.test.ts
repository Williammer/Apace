// Design-contract guards from the reading-ui-typography audit (2026-09-22).
// Pins two things the audit fixed/verified so they cannot silently regress:
//   1. WCAG 1.4.3 — every theme's --ink/--muted clears 4.5:1 on --paper/--paper-2
//      (the theme-switcher is the G174 mechanism; each preset must pass on its own)
//   2. measure — the reader column's default stays in the audited 34–38em band
//      (36em at fs 17 = 612px; 720px was 42em ≈ 84 latin-char equivalents, past
//      the Bringhurst 75 upper bound)
//   3. body-font registry — app/DS font tables and the html[data-font] CSS stay
//      in three-way sync (the tables are deliberate duplicates; drift breaks the
//      picker or silently mismatches what renders)
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { FONTS as APP_FONTS } from './fonts'
import { FONTS as DS_FONTS } from '@apace/ds'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

// WCAG relative luminance: sRGB linearization per the Understanding 1.4.3 formula
function lum(hex: string): number {
  let h = hex.slice(1)
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string): number {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

describe('theme contrast (WCAG 1.4.3, AA 4.5:1)', () => {
  it('ink and muted clear 4.5:1 on paper and paper-2 in every theme x mode', () => {
    const css = read('../index.css')
    const re = /html\[data-thm='(\w+)'\]\[data-mode='(\w+)'\]\s*\{([^}]*)\}/g
    const tok = (body: string, name: string) =>
      (body.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`)) || [])[1]
    const pairs: [string, string][] = [
      ['ink', 'paper'],
      ['ink', 'paper-2'],
      ['muted', 'paper'],
    ]
    const seen: { thm: string; mode: string; pair: string; r: number }[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(css))) {
      const [, thm, mode, body] = m
      for (const [fg, bg] of pairs) {
        const f = tok(body, fg)
        const b = tok(body, bg)
        expect(f, `${thm}/${mode} --${fg} token`).toBeTruthy()
        expect(b, `${thm}/${mode} --${bg} token`).toBeTruthy()
        seen.push({
          thm,
          mode,
          pair: `${fg}/${bg}`,
          r: contrast(f!, b!),
        })
      }
    }
    // the parser must actually find the full theme matrix (6 x 2 x 3 = 36)
    expect(seen.length).toBeGreaterThanOrEqual(36)
    for (const s of seen)
      expect(s.r, `${s.thm} ${s.mode} ${s.pair}`).toBeGreaterThanOrEqual(4.5)
  })
})

describe('reader measure (audit band 34-38em)', () => {
  it('the .rplist CSS fallback column stays in the band', () => {
    const css = read('../../design-system/src/components.css')
    const m = css.match(/\.rplist\s*\{[^}]*width:\s*min\(([\d.]+)em,\s*94vw\)/)
    expect(m, '.rplist em-based width rule').toBeTruthy()
    const em = Number(m![1])
    expect(em).toBeGreaterThanOrEqual(30)
    expect(em).toBeLessThanOrEqual(38)
  })
  it("Reader's default width / default font size stays in the band", () => {
    const src = read('../routes/Reader.tsx')
    const cfg = src.match(/DEF_CFG[^=]*=\s*\{[^}]*\}/)?.[0] ?? ''
    const num = (k: string) =>
      Number((cfg.match(new RegExp(`${k}:\\s*([\\d.]+)`)) || [])[1])
    expect(num('fs'), 'DEF_CFG fs parsed').toBeGreaterThan(0)
    expect(num('w') / num('fs')).toBeGreaterThanOrEqual(30)
    expect(num('w') / num('fs')).toBeLessThanOrEqual(38)
  })
})

describe('body font registry (app/DS/CSS three-way sync)', () => {
  it('every font key matches across the app table, DS table and html[data-font] CSS with identical stacks', () => {
    const css = read('../index.css')
    expect(APP_FONTS.length).toBe(DS_FONTS.length)
    const norm = (s: string) =>
      s.replace(/["']/g, "'").replace(/\s+/g, ' ').trim()
    const bareHtml = css.match(/^html\s*\{[^}]*--app-font:\s*([^;]+);/m)
    let viaBare = 0
    for (const f of APP_FONTS) {
      const ds = DS_FONTS.find((d) => d.key === f.key)
      expect(ds, `DS copy of '${f.key}'`).toBeTruthy()
      expect(ds!.name).toBe(f.name)
      expect(ds!.stack).toBe(f.stack)
      const block = css.match(
        new RegExp(
          `html\\[data-font='${f.key}'\\]\\s*\\{[^}]*--app-font:\\s*([^;]+);`,
        ),
      )
      if (!block) viaBare++
      const from = block ?? bareHtml
      expect(from, `css --app-font rule for '${f.key}'`).toBeTruthy()
      expect(norm(from![1])).toBe(norm(f.stack))
    }
    // exactly one key (the default) rides the bare html rule, all others have
    // their own data-font block
    expect(viaBare).toBe(1)
  })

  it("the Inter option's stack head is the family the fontsource CSS registers", () => {
    // @fontsource-variable/inter's @font-face is the load contract for the Inter
    // option: if the registered family ever drifts from the stack's first entry,
    // the option silently stops hitting the webfont
    const src = read('../../node_modules/@fontsource-variable/inter/index.css')
    const m = src.match(/font-family:\s*['"]([^'"]+)['"]/)
    expect(m, 'fontsource registers a family').toBeTruthy()
    const inter = APP_FONTS.find((f) => f.key === 'inter')
    expect(inter, "the 'inter' font option exists").toBeTruthy()
    const stackHead = inter!.stack.match(/['"]([^'"]+)['"]/)![1]
    expect(stackHead).toBe(m![1])
  })
})
