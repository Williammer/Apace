import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfTextItem {
  str: string
  transform: number[]
}
type TocEntry = { t: string; off: number }

// PDF -> plain text + TOC anchors: after getTextContent, cluster items into lines by y, sort within a line by x (spec: prototype heuristics)
// toc comes from the PDF bookmark outline; off = the page's start offset in the concatenated text (no blank lines within a line, collapse doesn't change length)
export async function parsePdf(
  buf: ArrayBuffer,
  onProgress?: (msg: string) => void,
): Promise<{ text: string; toc?: TocEntry[] }> {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise
  // Pages are independent: extract text in parallel (pdf.js worker round-trips dominate), report progress by completions
  let parsed = 0
  const pages = await Promise.all(
    Array.from({ length: pdf.numPages }, async (_, k) => {
      const tc = await (await pdf.getPage(k + 1)).getTextContent()
      onProgress?.(`解析 PDF ${++parsed}/${pdf.numPages} 页`)
      const rows: { y: number; parts: { x: number; s: string }[] }[] = []
      for (const raw of tc.items as unknown as PdfTextItem[]) {
        if (!raw.str) continue
        const y = Math.round(raw.transform[5])
        const row = rows.find((r) => Math.abs(r.y - y) < 3)
        if (row) row.parts.push({ x: raw.transform[4], s: raw.str })
        else rows.push({ y, parts: [{ x: raw.transform[4], s: raw.str }] })
      }
      rows.sort((a, b) => b.y - a.y)
      const lines = rows
        .map((r) => {
          let line = ''
          for (const p of r.parts.sort((a, b) => a.x - b.x)) {
            if (line && /[A-Za-z0-9]$/.test(line) && /^[A-Za-z0-9]/.test(p.s))
              line += ' '
            line += p.s
          }
          return line.trim()
        })
        .filter(Boolean)
      return lines.join('\n')
    }),
  )
  const pageOff: number[] = []
  let acc = 0
  for (const p of pages) {
    pageOff.push(acc)
    acc += p.length + 2
  }

  // bookmark outline -> page offsets; no bookmarks or a parse failure means no TOC (the outer layer degrades gracefully)
  let toc: TocEntry[] | undefined
  try {
    const outline = await pdf.getOutline()
    if (outline?.length) {
      const flat: { title: string; dest: unknown }[] = []
      const walk = (items: typeof outline) => {
        for (const it of items) {
          flat.push(it)
          if (it.items?.length) walk(it.items)
        }
      }
      walk(outline)
      // Outline lookups are independent; Promise.all keeps the original order
      const out = (
        await Promise.all(
          flat.map(async (it) => {
            const dest =
              typeof it.dest === 'string'
                ? await pdf.getDestination(it.dest)
                : it.dest
            const ref = Array.isArray(dest) ? dest[0] : null
            if (ref == null) return null
            const idx = await pdf.getPageIndex(ref as never)
            if (!it.title?.trim() || pageOff[idx] == null) return null
            return { t: it.title.trim().slice(0, 16), off: pageOff[idx] }
          }),
        )
      ).filter((x): x is TocEntry => x != null)
      if (out.length >= 2) toc = out
    }
  } catch {
    /* no/broken bookmarks: silently degrade to no TOC */
  }

  return {
    text: pages
      .join('\n\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    toc,
  }
}
