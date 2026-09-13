import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfTextItem { str: string; transform: number[] }
type TocEntry = { t: string; off: number }

// PDF → 纯文本 + 目录锚点：getTextContent 后按 y 坐标聚成行，行内按 x 排序（spec：原型启发式）
// toc 来自 PDF 书签 outline，off = 该页在拼接文本中的起始偏移（行内无连续空行，collapse 不改变长度）
export async function parsePdf(buf: ArrayBuffer, onProgress?: (msg: string) => void): Promise<{ text: string; toc?: TocEntry[] }> {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise
  const pages: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(`解析 PDF ${i}/${pdf.numPages} 页`)
    const tc = await (await pdf.getPage(i)).getTextContent()
    const rows: { y: number; parts: { x: number; s: string }[] }[] = []
    for (const raw of tc.items as unknown as PdfTextItem[]) {
      if (!raw.str) continue
      const y = Math.round(raw.transform[5])
      const row = rows.find(r => Math.abs(r.y - y) < 3)
      if (row) row.parts.push({ x: raw.transform[4], s: raw.str })
      else rows.push({ y, parts: [{ x: raw.transform[4], s: raw.str }] })
    }
    rows.sort((a, b) => b.y - a.y)
    const lines = rows.map(r => {
      let line = ''
      for (const p of r.parts.sort((a, b) => a.x - b.x)) {
        if (line && /[A-Za-z0-9]$/.test(line) && /^[A-Za-z0-9]/.test(p.s)) line += ' '
        line += p.s
      }
      return line.trim()
    }).filter(Boolean)
    pages.push(lines.join('\n'))
  }
  const pageOff: number[] = []
  let acc = 0
  for (const p of pages) { pageOff.push(acc); acc += p.length + 2 }

  // 书签 outline → 页偏移；无书签或解析失败则无目录（外层自然退化为无 TOC 列）
  let toc: TocEntry[] | undefined
  try {
    const outline = await pdf.getOutline()
    if (outline?.length) {
      const flat: { title: string; dest: unknown }[] = []
      const walk = (items: typeof outline) => { for (const it of items) { flat.push(it); if (it.items?.length) walk(it.items) } }
      walk(outline)
      const out: TocEntry[] = []
      for (const it of flat) {
        const dest = typeof it.dest === 'string' ? await pdf.getDestination(it.dest) : it.dest
        const ref = Array.isArray(dest) ? dest[0] : null
        if (ref == null) continue
        const idx = await pdf.getPageIndex(ref as never)
        if (!it.title?.trim() || pageOff[idx] == null) continue
        out.push({ t: it.title.trim().slice(0, 16), off: pageOff[idx] })
      }
      if (out.length >= 2) toc = out
    }
  } catch { /* 无书签/坏书签：静默降级为无目录 */ }

  return { text: pages.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(), toc }
}
