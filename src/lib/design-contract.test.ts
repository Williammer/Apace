// Design-contract guards (font registry round, 2026-09-24):
// app/DS font tables and the html[data-font] CSS stay in three-way sync (the
// tables are deliberate duplicates; drift breaks the picker or silently
// mismatches what renders), and the Inter option's stack head is the family
// the fontsource CSS actually registers.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { FONTS as APP_FONTS } from './fonts'
import { FONTS as DS_FONTS } from '@apace/ds'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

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
