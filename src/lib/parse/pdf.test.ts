// @vitest-environment jsdom
// PDF rich inference: headings by size ratio, emphasis from font objects, images from
// the operator-list pass. Fixture is hand-written PDF syntax so every signal is exact.
// Images encode via the canvas-free PNG path, so jsdom covers them end to end.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parsePdf } from './pdf'
import { CJK } from './shared'

// 18pt bold heading / 12pt body with an inline bold run / an 18pt bare page number /
// an embedded 2x2 RGB image mid-page / a 12pt italic line
function fixture(): ArrayBuffer {
  const img = Buffer.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 0])
  const content = [
    'BT /F2 18 Tf 50 740 Td (Chapter One) Tj ET',
    'BT /F1 12 Tf 50 700 Td (Mix of ) Tj /F2 12 Tf (bold) Tj /F1 12 Tf ( and plain.) Tj ET',
    'BT /F2 18 Tf 50 680 Td (3) Tj ET',
    'q 30 0 0 20 50 600 cm /Im1 Do Q',
    'BT /F1 12 Tf 50 560 Td (Body after image.) Tj ET',
    'BT /F3 12 Tf 50 520 Td (Italic note.) Tj ET',
  ].join('\n')
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R /Outlines 9 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> /XObject << /Im1 8 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>',
    `<< /Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length ${img.length} >>\nstream\n${img.toString('latin1')}\nendstream`,
    // outline: two bookmarks on the single page, first title over 16 chars
    '<< /Type /Outlines /First 10 0 R /Last 11 0 R /Count 2 >>',
    '<< /Title (A Very Long Outline Title Over Sixteen Chars) /Parent 9 0 R /Next 11 0 R /Dest [3 0 R /XYZ 0 740 null] >>',
    '<< /Title (Body After Image) /Parent 9 0 R /Prev 10 0 R /Dest [3 0 R /XYZ 0 560 null] >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offs: number[] = []
  objs.forEach((o, i) => {
    offs.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  for (const o of offs) pdf += `${String(o).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  const buf = new Uint8Array(pdf.length)
  buf.set(Buffer.from(pdf, 'latin1'))
  return buf.buffer
}

describe('parsePdf (rich inference)', () => {
  it('keeps the exact line text and derives it from the blocks', async () => {
    const r = await parsePdf(fixture())
    expect(r.text).toBe(
      'Chapter One\nMix of bold and plain.\n3\nBody after image.\nItalic note.',
    )
    const textBlocks = r.blocks!.filter((b) => b.type !== 'img')
    // '\n' within the (single) page, '\n\n' across pages — same joins the parser used
    expect(textBlocks.map((b) => b.text).join('\n')).toBe(r.text)
  })

  it('types heading-sized lines h (level by ratio) but never bare page numbers', async () => {
    const r = await parsePdf(fixture())
    const b = r.blocks!
    expect(b[0]).toMatchObject({ type: 'h', level: 2, text: 'Chapter One' })
    expect(b.find((x) => x.text === '3')).toMatchObject({ type: 'p' })
    expect(b.filter((x) => x.type === 'h')).toHaveLength(1)
  })

  it('marks the bold run and the italic line exactly', async () => {
    const r = await parsePdf(fixture())
    const mix = r.blocks!.find((x) => x.text === 'Mix of bold and plain.')!
    expect(mix.marks?.b).toEqual([[7, 11]]) // 'bold'
    expect(mix.marks?.i).toBeUndefined()
    const ital = r.blocks!.find((x) => x.text === 'Italic note.')!
    expect(ital.marks?.i).toEqual([[0, 12]])
  })

  it('extracts the embedded image to a PNG asset without canvas (encodePng)', async () => {
    const r = await parsePdf(fixture())
    const imgBlock = r.blocks!.find((x) => x.type === 'img')
    expect(imgBlock).toBeTruthy()
    const a = r.assets![0]
    expect(a.type).toBe('image/png')
    expect(imgBlock!.asset).toBe(a.id)
    // decode our own PNG: chunk walk + inflate pins the exact pixels (guards
    // against unit-confusion bugs in the RGB->RGBA expansion)
    const bytes = new Uint8Array(await a.data.arrayBuffer())
    expect([...bytes.slice(0, 8)]).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ])
    const dv = new DataView(bytes.buffer)
    let pos = 8
    let idat = new Uint8Array(0)
    while (pos < bytes.length) {
      const len = dv.getUint32(pos)
      const typ = String.fromCharCode(...bytes.slice(pos + 4, pos + 8))
      if (typ === 'IDAT')
        idat = new Uint8Array([...idat, ...bytes.slice(pos + 8, pos + 8 + len)])
      pos += 12 + len
    }
    const src: ReadableStream<Uint8Array> =
      typeof Blob.prototype.stream === 'function'
        ? new Blob([idat]).stream()
        : new ReadableStream({
            // jsdom Blob has no .stream(); a one-shot stream feeds the same bytes
            start(c) {
              c.enqueue(idat)
              c.close()
            },
          })
    const inflated = new Uint8Array(
      await new Response(
        src.pipeThrough(
          new DecompressionStream('deflate') as unknown as ReadableWritablePair<
            Uint8Array,
            Uint8Array
          >,
        ),
      ).arrayBuffer(),
    )
    // fixture image: 2x2 RGB (red/green/blue/yellow) -> RGBA scanlines, filter 0
    expect([...inflated]).toEqual([
      0, 255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 0, 255, 255, 255, 255, 0, 255,
    ])
  })

  it('keeps outline entries with full titles (>16 chars) — truncation belongs to the render layer', async () => {
    const r = await parsePdf(fixture())
    expect(r.toc).toEqual([
      { t: 'A Very Long Outline Title Over Sixteen Chars', off: 0 },
      { t: 'Body After Image', off: 0 },
    ])
  })
})

// PyMuPDF-generated with an embedded Songti subset (self-contained, like the real
// books the experiment measured): letterspaced CJK with real space chars, a normal
// line, a mixed CJK/latin line, an embedded JPEG — the letterspaced-typesetting shape
describe('parsePdf (CJK seam squeeze, fitz fixture)', () => {
  // jsdom's URL can't resolve against file: bases, so use a cwd-relative path;
  // a fresh copy each call because pdf.js detaches the buffer it parses
  const fixtureAb = () => {
    const buf = readFileSync('src/lib/parse/fixtures/cjk-seams.pdf')
    return buf.buffer.slice(
      buf.byteOffset,
      buf.byteOffset + buf.byteLength,
    ) as ArrayBuffer
  }

  it('squeezes letterspaced CJK seams, keeps numeral/latin spaces', async () => {
    const r = await parsePdf(fixtureAb())
    expect(r.text).toContain('版权所有：字距拉开的真实空格。')
    expect(r.text).toContain('正常中文没有空格，标点保留。')
    // '第 1'/'1 章'/'留 123'/'ABC 数' seams stay (a neighbor is latin);
    // '章 混' goes (both sides CJK — same semantics as the epub Collector)
    expect(r.text).toContain('第 1 章混排保留 123 ABC 数字空格。')
    // no CJK-space-CJK seam survives anywhere in the extracted text
    expect(new RegExp(`(${CJK.source}) +(${CJK.source})`).test(r.text)).toBe(
      false,
    )
  })

  it('extracts the embedded image on the fitz fixture too', async () => {
    const r = await parsePdf(fixtureAb())
    expect(r.assets?.[0].type).toBe('image/png')
    expect(r.blocks!.some((b) => b.type === 'img' && b.asset)).toBe(true)
  })
})
