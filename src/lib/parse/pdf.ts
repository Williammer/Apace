import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { v7 as uuid } from 'uuid'
import type { ReaderBlock } from '@apace/ds'
import type { ParseAsset } from './epub'

// Real browsers need the worker URL spelled out; node/jsdom (tests) must NOT get it —
// the vite ?url path breaks pdf.js's dynamic import there, and without it pdf.js falls
// back to its bundled fake worker (which is how the spike ran)
if (typeof process === 'undefined')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfTextItem {
  str: string
  transform: number[]
  fontName?: string
}
type TocEntry = { t: string; off: number }

// Rich inference is degraded-by-design (specs/research/rich-format-import-for-apace.md §1):
// headings come from font size + the serif->sans switch (宋体正文/黑体标题 convention), emphasis
// from the font objects one getOperatorList() pass resolves, images from the same pass.
// Nothing here is allowed to fail an import — every rich step degrades to plain lines.
const IMG_MAX = 4 * 1024 * 1024 // converted PNG cap; larger art is skipped
const IMG_PIXELS = 12_000_000 // decoded-pixel cap before canvas work
const HEAD_MAX_LEN = 50 // a heading-sized line longer than this is body text (lead-ins etc.)
const { OPS, ImageKind } = pdfjs
const TEXT_OPS = new Set([
  OPS.showText,
  OPS.showSpacedText,
  OPS.nextLineShowText,
  OPS.nextLineSetSpacingShowText,
])
const H_RE = /^\d{1,4}$/ // bare page numbers: heading-sized but never headings

// One visual line: assembled text + per-part char runs (offsets already trim-shifted)
interface Line {
  text: string
  runs: { s: number; e: number; b: boolean; i: boolean }[]
  size: number
  family?: string
}
interface Row {
  y: number
  parts: {
    x: number
    s: string
    size: number
    b: boolean
    i: boolean
    family?: string
  }[]
}
interface PendingImg {
  afterRow: Row | null // null = before any text on the page
  lineIdx?: number // resolved after line assembly: -1 = page top
  objId?: string
  inline?: unknown // paintInlineImageXObject carries the image object in args directly
  asset?: string
}

// PDF -> text + inferred rich blocks + outline TOC: after getTextContent, cluster items
// into lines by y, sort within a line by x (spec: prototype heuristics). toc.off = the
// page's start offset in the concatenated text (no blank lines within a line, collapse
// doesn't change length). blocks derive the text ('\n' within a page, '\n\n' between),
// so the Reader's split(/\n+/) paragraph space is exactly today's line space.
export async function parsePdf(
  buf: ArrayBuffer,
  onProgress?: (msg: string) => void,
): Promise<{
  text: string
  toc?: TocEntry[]
  blocks?: ReaderBlock[]
  assets?: ParseAsset[]
}> {
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buf) })
  const pdf = await loadingTask.promise
  const assets: ParseAsset[] = []
  const seenImg = new Set<string>() // repeated objIds = per-page watermarks/logos: anchor once
  try {
    // Page pool of 4: getOperatorList() decodes each page's images, so bounding the
    // in-flight pages keeps peak memory sane on image-heavy files (the worker itself
    // is single-threaded, so text throughput is unchanged)
    const N = pdf.numPages
    let parsed = 0
    let next = 0
    const pages: { lines: Line[]; imgs: PendingImg[] }[] = new Array(N)
    const worker = async () => {
      while (next < N) {
        const k = next++
        const page = await pdf.getPage(k + 1)
        pages[k] = await parsePage(page, seenImg, assets)
        onProgress?.(`解析 PDF ${++parsed}/${N} 页`)
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, N) }, worker))

    // ---- global body statistics -> heading inference (whole document, not per page)
    const sizeHist = new Map<number, number>()
    const famHist = new Map<string, number>()
    for (const p of pages)
      for (const ln of p.lines) {
        sizeHist.set(ln.size, (sizeHist.get(ln.size) ?? 0) + ln.text.length)
        if (ln.family)
          famHist.set(ln.family, (famHist.get(ln.family) ?? 0) + ln.text.length)
      }
    const bodySize = [...sizeHist.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    const bodyFam = [...famHist.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    const blocks: ReaderBlock[] = []
    const pageTexts: string[] = []
    for (const p of pages) {
      pageTexts.push(p.lines.map((l) => l.text).join('\n'))
      p.lines.forEach((ln, k) => {
        blocks.push(lineBlock(ln, bodySize, bodyFam))
        for (const im of p.imgs)
          if (im.lineIdx === k && im.asset)
            blocks.push({ type: 'img', text: '', asset: im.asset })
      })
      // page-top images (no preceding text on the page) lead the page
      for (const im of p.imgs)
        if (im.lineIdx === -1 && im.asset)
          blocks.push({ type: 'img', text: '', asset: im.asset })
    }

    const pageOff: number[] = []
    let acc = 0
    for (const p of pageTexts) {
      pageOff.push(acc)
      acc += p.length + 2
    }

    return {
      text: pageTexts
        .join('\n\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim(),
      toc: await outlineToc(pdf, pageOff),
      blocks: blocks.length ? blocks : undefined,
      assets: assets.length ? assets : undefined,
    }
  } finally {
    await loadingTask.destroy()
  }
}

// bookmark outline -> page offsets; no bookmarks or a parse failure means no TOC
// (the outer layer degrades gracefully)
async function outlineToc(
  pdf: pdfjs.PDFDocumentProxy,
  pageOff: number[],
): Promise<TocEntry[] | undefined> {
  try {
    const outline = await pdf.getOutline()
    if (!outline?.length) return undefined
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
          return { t: it.title.trim(), off: pageOff[idx] }
        }),
      )
    ).filter((x): x is TocEntry => x != null)
    return out.length >= 2 ? out : undefined
  } catch {
    return undefined
  }
}

// Font bold/italic flags: resolved by the operator-list pass; best-effort per font
function fontFlagsOf(
  page: pdfjs.PDFPageProxy,
  items: PdfTextItem[],
): Map<string, { b: boolean; i: boolean }> {
  const flags = new Map<string, { b: boolean; i: boolean }>()
  for (const name of new Set(items.map((i) => i.fontName).filter(Boolean))) {
    try {
      const f = (
        page.commonObjs as {
          get(k: string): { bold?: boolean; italic?: boolean } | undefined
        }
      ).get(name as string)
      if (f) flags.set(name as string, { b: !!f.bold, i: !!f.italic })
    } catch {
      /* font not resolved: flags stay off — plain rendering */
    }
  }
  return flags
}

// Paint-op walk: count text-show ops up to each image op — that count maps 1:1 onto
// non-empty items (spike-verified), giving the image its anchor row. Dedup keeps
// repeated logos/watermarks to their first occurrence.
function collectImages(
  ops: { fnArray: number[]; argsArray: unknown[][] },
  nonEmptyRows: { row: Row }[],
  seenImg: Set<string>,
): PendingImg[] {
  const imgs: PendingImg[] = []
  let textOps = 0
  ops.fnArray.forEach((fn, k) => {
    if (TEXT_OPS.has(fn)) {
      textOps++
      return
    }
    const args = ops.argsArray[k] ?? []
    const afterRow = nonEmptyRows[textOps - 1]?.row ?? null
    if (fn === OPS.paintImageXObject) {
      const objId = args[0] as string
      if (objId && !seenImg.has(objId)) {
        seenImg.add(objId)
        imgs.push({ afterRow, objId })
      }
    } else if (fn === OPS.paintInlineImageXObject) {
      imgs.push({ afterRow, inline: args[0] })
    }
  })
  return imgs
}

// objs are resolved by now (the operator-list pass decoded them); each image converts
// to a blob or drops out, then the page's decoded data is released
async function convertImages(
  page: pdfjs.PDFPageProxy,
  imgs: PendingImg[],
  assets: ParseAsset[],
): Promise<void> {
  for (const im of imgs) {
    let obj: unknown = im.inline
    if (im.objId) {
      try {
        obj = (page.objs as { get(k: string): unknown }).get(im.objId)
      } catch {
        obj = null
      }
    }
    const blob = await toPngBlob(obj)
    if (blob) {
      const id = uuid()
      assets.push({ id, type: 'image/png', data: blob })
      im.asset = id
    }
  }
  try {
    page.cleanup() // release the decoded image data now that it is a blob
  } catch {
    /* cleanup races a render we never started: harmless */
  }
}

// One page: lines from y/x clustering (today's algorithm, now recording per-part size,
// font flags and char offsets), plus images anchored by content-stream order. Every rich
// step is best-effort: on failure the page still yields its plain lines.
async function parsePage(
  page: pdfjs.PDFPageProxy,
  seenImg: Set<string>,
  assets: ParseAsset[],
): Promise<{ lines: Line[]; imgs: PendingImg[] }> {
  const tc = await page.getTextContent()
  const items = tc.items as unknown as PdfTextItem[]

  // One operator-list pass resolves the fonts AND decodes the images (spike-settled);
  // failing it just means a plain-text page
  let ops: { fnArray: number[]; argsArray: unknown[][] } | null = null
  try {
    ops = (await page.getOperatorList()) as never
  } catch {
    ops = null
  }
  const fontFlags = ops ? fontFlagsOf(page, items) : new Map()

  const rows: Row[] = []
  const nonEmptyRows: { row: Row }[] = [] // content order, for image anchoring
  for (const raw of items) {
    if (!raw.str) continue
    const y = Math.round(raw.transform[5])
    let row = rows.find((r) => Math.abs(r.y - y) < 3)
    if (!row) {
      row = { y, parts: [] }
      rows.push(row)
    }
    const fl = raw.fontName ? fontFlags.get(raw.fontName) : undefined
    const fam = raw.fontName
      ? (tc.styles as Record<string, { fontFamily?: string }> | undefined)?.[
          raw.fontName
        ]?.fontFamily
      : undefined
    row.parts.push({
      x: raw.transform[4],
      s: raw.str,
      size: Math.abs(raw.transform[3]),
      b: !!fl?.b,
      i: !!fl?.i,
      family: fam,
    })
    nonEmptyRows.push({ row })
  }
  rows.sort((a, b) => b.y - a.y)
  const imgs = ops ? collectImages(ops, nonEmptyRows, seenImg) : []
  if (ops) await convertImages(page, imgs, assets)

  // Line index per surviving row (dropped rows anchor to the previous survivor; -1 = page top)
  const lineIdxOf = new Map<Row, number>()
  let li = -1
  for (const r of rows) {
    const has = r.parts.some((p) => p.s.trim())
    if (has) li++
    lineIdxOf.set(r, li)
  }
  for (const im of imgs)
    im.lineIdx = im.afterRow ? (lineIdxOf.get(im.afterRow) ?? -1) : -1

  const lines: Line[] = []
  for (const r of rows) {
    let line = ''
    const runs: { s: number; e: number; b: boolean; i: boolean }[] = []
    let size = 0
    const famCount = new Map<string, number>()
    for (const p of r.parts.sort((a, b) => a.x - b.x)) {
      if (line && /[A-Za-z0-9]$/.test(line) && /^[A-Za-z0-9]/.test(p.s))
        line += ' '
      runs.push({ s: line.length, e: line.length + p.s.length, b: p.b, i: p.i })
      line += p.s
      size = Math.max(size, p.size)
      if (p.family)
        famCount.set(p.family, (famCount.get(p.family) ?? 0) + p.s.length)
    }
    const lead = line.length - line.trimStart().length
    const text = line.trim()
    if (!text) continue
    const family = [...famCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    lines.push({
      text,
      size,
      family,
      runs: runs
        .map((rn) => ({
          s: Math.max(0, rn.s - lead),
          e: Math.min(text.length, rn.e - lead),
          b: rn.b,
          i: rn.i,
        }))
        .filter((rn) => rn.e > rn.s),
    })
  }
  return { lines, imgs }
}

// Heading inference over one line: size clearly above the body mode, or a serif->sans
// switch (黑体 for headings over 宋体 body) on a short line. Page numbers never count.
function lineBlock(
  ln: Line,
  bodySize: number | undefined,
  bodyFam: string | undefined,
): ReaderBlock {
  const ratio = bodySize ? ln.size / bodySize : 1
  const switchy =
    ln.family === 'sans-serif' && bodyFam === 'serif' && ln.text.length >= 2
  const heading =
    bodySize != null &&
    ln.text.length <= HEAD_MAX_LEN &&
    !H_RE.test(ln.text) &&
    (ratio >= 1.15 || (switchy && ratio >= 1))
  if (!heading) return { type: 'p', text: ln.text, ...(marksOf(ln) ?? {}) }
  const level = (ratio >= 1.7 ? 1 : ratio >= 1.35 ? 2 : 3) as 1 | 2 | 3
  return { type: 'h', level, text: ln.text }
}

function marksOf(ln: Line): { marks?: ReaderBlock['marks'] } {
  // merge overlapping/adjacent same-flag runs, then trim whitespace off the ends —
  // pdf.js itemizes spaces separately and a space rides whatever font was active
  // ('bold' followed by a bold-font space), which would stretch the mark invisibly
  const merge = (flag: 'b' | 'i'): [number, number][] | undefined => {
    const out: [number, number][] = []
    for (const rn of ln.runs) {
      if (!rn[flag]) continue
      const last = out[out.length - 1]
      if (last && rn.s <= last[1]) last[1] = rn.e
      else out.push([rn.s, rn.e])
    }
    for (const r of out) {
      while (r[1] > r[0] && ln.text[r[1] - 1] === ' ') r[1]--
      while (r[1] > r[0] && ln.text[r[0]] === ' ') r[0]++
    }
    const trimmed = out.filter(([s, e]) => e > s)
    return trimmed.length ? trimmed : undefined
  }
  const b = merge('b')
  const i = merge('i')
  return b || i ? { marks: { ...(b ? { b } : {}), ...(i ? { i } : {}) } } : {}
}

// Decoded image object -> PNG blob. Two shapes depending on build/capabilities
// (browser-verified): the modern build hands over an ImageBitmap in `.bitmap`
// (data/kind stay empty); the legacy/node path gives {kind, data} bytes.
// Browser-only (canvas): in tests/node the image is skipped and the text path
// carries on — that is the degraded-but-useful contract.
// {kind, data} bytes -> RGBA (the legacy/node image shape); null for unknown kinds
function expandRgba(im: {
  width: number
  height: number
  kind?: number
  data: Uint8Array
}): Uint8ClampedArray<ArrayBuffer> | null {
  const { width: w, height: h, kind, data } = im
  const rgba = new Uint8ClampedArray(w * h * 4)
  if (kind === ImageKind.RGBA_32BPP) {
    rgba.set(data.subarray(0, rgba.length))
  } else if (kind === ImageKind.RGB_24BPP) {
    for (let i = 0, j = 0; j < w * h; i += 3, j += 4) {
      rgba[j] = data[i]
      rgba[j + 1] = data[i + 1]
      rgba[j + 2] = data[i + 2]
      rgba[j + 3] = 255
    }
  } else if (kind === ImageKind.GRAYSCALE_1BPP) {
    const stride = (w + 7) >> 3
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = (data[y * stride + (x >> 3)] >> (7 - (x & 7))) & 1
        const j = (y * w + x) * 4
        rgba[j] = rgba[j + 1] = rgba[j + 2] = v ? 255 : 0
        rgba[j + 3] = 255
      }
  } else return null
  return rgba
}

async function toPngBlob(o: unknown): Promise<Blob | null> {
  const im = o as {
    width?: number
    height?: number
    kind?: number
    data?: Uint8Array
    bitmap?: ImageBitmap | null
  }
  if (!im?.width || !im.height || im.width * im.height > IMG_PIXELS) return null
  const w = im.width
  const h = im.height
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')
  if (!ctx) return null // jsdom/no-canvas environments: skip the image, keep the text
  if (im.bitmap) {
    ctx.drawImage(im.bitmap, 0, 0)
  } else {
    if (!im.data) return null
    const rgba = expandRgba({
      width: w,
      height: h,
      kind: im.kind,
      data: im.data,
    })
    if (!rgba) return null
    ctx.putImageData(new ImageData(rgba, w, h), 0, 0)
  }
  return new Promise((res) =>
    cv.toBlob((b) => res(b && b.size <= IMG_MAX ? b : null), 'image/png'),
  )
}
