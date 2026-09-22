import { describe, expect, it } from 'vitest'
import { tocFromHeadings } from './import'

// Pins the TOC-completeness contract for the TXT path: titles ride to the DB
// verbatim (the TOC rail ellipsizes at render) — no parse-time 16-char cap.
describe('tocFromHeadings (TXT)', () => {
  it('keeps full titles longer than 16 chars and anchors them on their lines', () => {
    const long = '第十二章论持久战与阅读训练的关系和方法'
    const text = `${long}\n正文。\n第十三章短标题\n正文二。`
    expect(tocFromHeadings(text)).toEqual([
      { t: long, off: 0 },
      { t: '第十三章短标题', off: text.indexOf('第十三章短标题') },
    ])
  })

  it('still requires >= 2 anchors to count as a TOC', () => {
    expect(tocFromHeadings('第一章\n仅一章的内容')).toBeUndefined()
  })
})
