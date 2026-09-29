import { describe, expect, it } from 'vitest'
import { parseAny, tocFromHeadings } from './import'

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

// The format dispatch itself: txt parses with its heading TOC, and parser
// errors surface as the friendly Chinese the UI shows (not raw pdfjs English)
describe('parseAny (format dispatch)', () => {
  it('parses txt into text + heading TOC', async () => {
    const r = await parseAny(
      new File(['第一章 开始\n正文。\n第二章 结束\n正文。'], 'b.txt'),
    )
    expect(r.text).toContain('第一章 开始')
    expect(r.toc?.map((e) => e.t)).toEqual(['第一章 开始', '第二章 结束'])
    expect(r.title).toBeNull()
  })

  it('translates pdfjs errors into friendly Chinese', async () => {
    await expect(
      parseAny(new File([new Uint8Array([1, 2, 3, 4])], 'bad.pdf')),
    ).rejects.toThrow('不是有效的 PDF 文件')
  })
})
