import JSZip from 'jszip'
import { v7 as uuid } from 'uuid'
import type { ReaderBlock } from '@apace/ds'
import {
  CJK,
  IMG_MAX,
  tocOrNone,
  type ParseAsset,
  type TocEntry,
} from './shared'

const IMG_TYPE: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
}

// Block-level tags break the inline run (same set the old plain-text walk used)
const BLOCK_RE =
  /^(P|DIV|SECTION|ARTICLE|H[1-6]|LI|BLOCKQUOTE|PRE|FIGCAPTION|FIGURE|TR|UL|OL|DL|DD|DT|TABLE|HEADER|FOOTER|ASIDE|MAIN)$/

// container.xml -> OPF -> manifest + spine: the package-structure half of the
// parse, with the title; all structural misses throw the Chinese errors the
// import layer surfaces
async function readOpf(zip: JSZip): Promise<{
  title: string | null
  base: string
  man: Map<string, { href: string; properties: string }>
  spineEl: Element | null
  spine: string[]
}> {
  const containerXml = await zip.file('META-INF/container.xml')?.async('string')
  if (!containerXml) throw new Error('EPUB 缺少 container.xml')
  const container = new DOMParser().parseFromString(
    containerXml,
    'application/xml',
  )
  const opfPath = container.querySelector('rootfile')?.getAttribute('full-path')
  if (!opfPath) throw new Error('EPUB 缺少 OPF 路径')
  const opfFile = zip.file(opfPath)
  if (!opfFile) throw new Error('EPUB 缺少 OPF 文件')
  const opf = new DOMParser().parseFromString(
    await opfFile.async('string'),
    'application/xml',
  )
  const titleEl = [...opf.getElementsByTagName('*')].find(
    (n) => n.localName === 'title',
  )
  const man = new Map<string, { href: string; properties: string }>()
  for (const it of opf.querySelectorAll('manifest > item')) {
    man.set(it.getAttribute('id') ?? '', {
      href: it.getAttribute('href') ?? '',
      properties: it.getAttribute('properties') ?? '',
    })
  }
  return {
    title: titleEl?.textContent?.trim() || null,
    base: opfPath.includes('/')
      ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1)
      : '',
    man,
    spineEl: opf.querySelector('spine'),
    spine: [...opf.querySelectorAll('spine > itemref')]
      .map((r) => man.get(r.getAttribute('idref') ?? '')?.href)
      .filter((href): href is string => !!href),
  }
}

// EPUB -> text + rich blocks + TOC anchors: hand-written OPF/spine parsing with JSZip (no epub.js).
// toc.off = the spine file's start character offset in the final concatenated text (the Reader lands on the last paragraph whose start <= off).
// blocks are data, never HTML: bold/italic ride as code-unit ranges over each block's plain
// text, images ride as zip-relative refs resolved to blobs — React renders them downstream,
// so nothing here ever needs a sanitizer.
export async function parseEpub(
  buf: ArrayBuffer,
  onProgress?: (msg: string) => void,
): Promise<{
  text: string
  title: string | null
  toc?: TocEntry[]
  blocks?: ReaderBlock[]
  assets?: ParseAsset[]
}> {
  const zip = await JSZip.loadAsync(buf)
  onProgress?.('解析 EPUB 目录…')
  const { title, base, man, spineEl, spine } = await readOpf(zip)

  const norm = (href: string, fromDir: string) =>
    decodeURIComponent(
      new URL(href, 'file:///' + fromDir).pathname.slice(1),
    ).replace(/^\.\//, '')

  // Read all spine files first (parallel zip decompression), then parse in order so offset bookkeeping and progress reporting stay sequential
  const entries = await Promise.all(
    spine.map(async (href) => {
      const path = norm(href, base)
      const f = zip.file(path) ?? zip.file(path.replace(/^\.\//, ''))
      if (!f) return null
      return {
        path,
        dir: path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '',
        s: await f.async('string'),
      }
    }),
  )

  // One Collector per chapter; text derives from the blocks ('\n\n' joins), so
  // toParaToc / starts[] / trainer offsets stay on the same text as before
  const blocks: ReaderBlock[] = []
  const parts: string[] = []
  const partOff = new Map<string, number>() // normalized path -> offset in the concatenated text
  const imgRefs: { path: string; block: ReaderBlock }[] = []
  let acc = 0
  let n = 0
  for (const e of entries) {
    if (!e) continue
    if (++n % 3 === 0) onProgress?.(`解析 EPUB 第 ${n} 章…`)
    const html = new DOMParser().parseFromString(e.s, 'text/html')
    const c = new Collector()
    walk(html.body ?? html.documentElement, c, { type: 'p' }, (el) => {
      const blk: ReaderBlock = { type: 'img', text: '' }
      const alt = el.getAttribute('alt')
      if (alt) blk.alt = alt
      c.blocks.push(blk)
      const src = el.getAttribute('src') ?? el.getAttribute('xlink:href') ?? ''
      imgRefs.push({
        path: src ? norm(src.split(/[?#]/)[0], e.dir) : '',
        block: blk,
      })
    })
    if (!c.blocks.length) continue
    const t = c.blocks
      .map((b) => b.text)
      .filter(Boolean)
      .join('\n\n')
    if (t) {
      const start = acc
      if (!partOff.has(e.path)) partOff.set(e.path, start)
      // 'path#id' keys let TOC hrefs with fragments land on their own block,
      // not the file start (same-file sections keep distinct offsets)
      for (const [id, local] of c.anchors)
        partOff.set(`${e.path}#${id}`, start + local)
      parts.push(t)
      acc += t.length + 2 // '\n\n'.length
    }
    blocks.push(...c.blocks)
  }
  const text = parts.join('\n\n')

  const assets = await resolveAssets(zip, imgRefs)

  const toc = await resolveToc(zip, man, spineEl, base, norm, partOff)
  return {
    text,
    title,
    toc,
    blocks: blocks.length ? blocks : undefined,
    assets: assets.length ? assets : undefined,
  }
}

// Images: read each referenced zip entry once (dedup by path), cap-checked, as
// Blobs; each img block gets its asset id
async function resolveAssets(
  zip: JSZip,
  imgRefs: { path: string; block: ReaderBlock }[],
): Promise<ParseAsset[]> {
  const byPath = new Map<string, ParseAsset | null>()
  await Promise.all(
    [...new Set(imgRefs.map((r) => r.path))]
      .filter(Boolean)
      .map(async (path) => {
        const f = zip.file(path) ?? zip.file(path.replace(/^\.\//, ''))
        const type = IMG_TYPE[(path.split('.').pop() ?? '').toLowerCase()]
        if (!f || !type) {
          byPath.set(path, null)
          return
        }
        const data = await f.async('arraybuffer')
        byPath.set(
          path,
          data.byteLength > IMG_MAX
            ? null
            : { id: uuid(), type, data: new Blob([data], { type }) },
        )
      }),
  )
  const assets: ParseAsset[] = []
  for (const r of imgRefs) {
    const a = byPath.get(r.path)
    if (!a) continue
    if (!assets.includes(a)) assets.push(a)
    r.block.asset = a.id
  }
  return assets
}

// TOC: EPUB3 nav page (manifest properties includes nav) first, EPUB2 NCX as fallback
async function resolveToc(
  zip: JSZip,
  man: Map<string, { href: string; properties: string }>,
  spineEl: Element | null,
  base: string,
  norm: (href: string, fromDir: string) => string,
  partOff: Map<string, number>,
): Promise<TocEntry[] | undefined> {
  // href -> partOff key: path plus '#fragment' when present (anchors resolve to
  // their own block; the fragment is dropped only as a fallback to the file start)
  const key = (raw: string, dir: string) => {
    const [p, frag] = raw.split('#')
    const path = norm(p, dir)
    return frag ? `${path}#${frag}` : path
  }
  const navItem = [...man.values()].find((m) => /\bnav\b/.test(m.properties))
  if (navItem?.href) {
    const navPath = norm(navItem.href, base)
    const f = zip.file(navPath)
    if (f) {
      const navDir = navPath.includes('/')
        ? navPath.slice(0, navPath.lastIndexOf('/') + 1)
        : ''
      const doc = new DOMParser().parseFromString(
        await f.async('string'),
        'text/html',
      )
      // scope to the toc-typed nav: the landmarks/page-list navs in the same
      // document would otherwise leak their anchors into the TOC
      const navs = [...doc.querySelectorAll('nav')]
      const scope =
        navs.find((n) => n.getAttribute('epub:type') === 'toc') ?? doc
      const toc = pickAnchors(
        [...scope.querySelectorAll('a[href]')].map((a) => ({
          t: (a.textContent ?? '').trim(),
          href: key(a.getAttribute('href') ?? '', navDir),
        })),
        partOff,
      )
      if (toc) return toc
    }
  }
  const ncxId = spineEl?.getAttribute('toc')
  const ncxHref = ncxId
    ? man.get(ncxId)?.href
    : [...man.values()].find((m) => /\.ncx$/i.test(m.href))?.href
  if (!ncxHref) return undefined
  const ncxPath = norm(ncxHref, base)
  const f = zip.file(ncxPath)
  if (!f) return undefined
  const ncxDir = ncxPath.includes('/')
    ? ncxPath.slice(0, ncxPath.lastIndexOf('/') + 1)
    : ''
  const doc = new DOMParser().parseFromString(
    await f.async('string'),
    'application/xml',
  )
  return pickAnchors(
    [...doc.querySelectorAll('navPoint')].map((p) => ({
      t: p.querySelector('navLabel text')?.textContent?.trim() ?? '',
      href: key(p.querySelector('content')?.getAttribute('src') ?? '', ncxDir),
    })),
    partOff,
  )
}

// href -> spine offset lookup; filters empty titles / misses / duplicate offsets
// (cover pages etc. pointing at the same file). Titles are NOT truncated — the
// TOC rail ellipsizes at render time.
function pickAnchors(
  items: { t: string; href: string }[],
  partOff: Map<string, number>,
): TocEntry[] | undefined {
  const out: TocEntry[] = []
  const seen = new Set<number>()
  for (const it of items) {
    if (!it.t) continue
    const off =
      partOff.get(it.href) ??
      (it.href.includes('#')
        ? partOff.get(it.href.split('#')[0]) // anchor id not captured -> file start
        : undefined)
    if (off == null || seen.has(off)) continue
    seen.add(off)
    out.push({ t: it.t, off })
  }
  return tocOrNone(out)
}

interface Ctx {
  type: ReaderBlock['type']
  level?: 1 | 2 | 3
}

// XHTML DOM -> blocks: block tags flush the inline run (typed ones — h/blockquote/li —
// set the block kind for their subtree), BR ends the paragraph (the old text output
// let it split paragraphs too), b/strong em/i are recorded as mark ranges inline
function walk(
  node: Node,
  c: Collector,
  ctx: Ctx,
  onImage: (el: Element) => void,
): void {
  for (const n of Array.from(node.childNodes)) {
    if (n.nodeType === 3) {
      c.push(n.nodeValue ?? '')
      continue
    }
    if (n.nodeType !== 1) continue
    const el = n as Element
    const tag = el.tagName
    // RT/RP = ruby readings/parens: annotations, not content — keeping them
    // pollutes the text stream and the trainer's unit counting
    if (/^(SCRIPT|STYLE|HEAD|SVG|RT|RP)$/.test(tag)) continue
    const id = el.getAttribute('id')
    if (id) c.anchor(id)
    if (tag === 'BR') {
      c.flush(ctx.type, ctx.level)
      continue
    }
    if (tag === 'IMG' || tag === 'IMAGE') {
      c.flush(ctx.type, ctx.level)
      onImage(el)
      continue
    }
    if (/^(B|STRONG)$/.test(tag)) {
      c.depthB++
      walk(el, c, ctx, onImage)
      c.depthB--
      continue
    }
    if (/^(EM|I)$/.test(tag)) {
      c.depthI++
      walk(el, c, ctx, onImage)
      c.depthI--
      continue
    }
    if (BLOCK_RE.test(tag)) {
      c.flush(ctx.type, ctx.level)
      const m = /^H([1-6])$/.exec(tag)
      const next: Ctx = m
        ? { type: 'h', level: Math.min(Number(m[1]), 3) as 1 | 2 | 3 }
        : tag === 'BLOCKQUOTE' || tag === 'PRE'
          ? { type: 'quote' }
          : tag === 'LI'
            ? { type: 'li' }
            : ctx
      walk(el, c, next, onImage)
      // the block's own trailing content flushes AS the block (a heading's text
      // must land in an h block, not the enclosing paragraph type)
      c.flush(next.type, next.level)
      continue
    }
    walk(el, c, ctx, onImage)
  }
}

// Gathers one chapter's rich blocks. Whitespace is normalized AT PUSH TIME — seam
// collapses and CJK space-squeezes happen before ranges are recorded, so every
// [start, end) lands in the final text's coordinate space by construction.
// Also tracks where each id'd element's block starts (chapter-local offset), so
// TOC fragment hrefs (#id) resolve to their own paragraph instead of the file start.
class Collector {
  blocks: ReaderBlock[] = []
  anchors = new Map<string, number>()
  private buf = ''
  private bMarks: [number, number][] = []
  private iMarks: [number, number][] = []
  private textLen = 0 // running length of the chapter text incl. '\n\n' joins
  private blockStart = 0 // where the in-progress block began
  depthB = 0
  depthI = 0

  // First occurrence wins (ids are unique per spec); mid-paragraph anchors point
  // at their paragraph's start, block-start anchors at the next block
  anchor(id: string) {
    if (!this.anchors.has(id))
      this.anchors.set(id, this.buf ? this.blockStart : this.textLen)
  }

  push(raw: string) {
    const s = raw.replace(/\s+/g, ' ')
    if (!s.trim()) {
      if (this.buf && !this.buf.endsWith(' ')) this.buf += ' '
      return
    }
    let head = s
    if (!this.buf) {
      head = head.replace(/^ +/, '')
    } else {
      if (head.startsWith(' ') && this.buf.endsWith(' ')) {
        head = head.slice(1) // double boundary space -> one
      } else if (head.startsWith(' ') && CJK.test(this.buf.slice(-1))) {
        head = head.slice(1) // CJK + space + CJK -> no space
      }
      if (
        this.buf.endsWith(' ') &&
        head &&
        CJK.test(head[0]) &&
        this.buf.length >= 2 &&
        CJK.test(this.buf[this.buf.length - 2])
      ) {
        this.buf = this.buf.slice(0, -1)
      }
    }
    if (!head) return
    if (!this.buf) this.blockStart = this.textLen
    const start = this.buf.length
    this.buf += head
    if (this.depthB) this.bMarks.push([start, this.buf.length])
    if (this.depthI) this.iMarks.push([start, this.buf.length])
  }

  // End the current paragraph; empty runs vanish. Only trailing spaces can remain
  // untrimmed (every push strips leading space at block start), so clamping mark
  // ends to the trimmed length is enough to keep ranges exact
  flush(type: ReaderBlock['type'], level?: 1 | 2 | 3) {
    const text = this.buf.replace(/ +$/, '')
    this.buf = ''
    if (!text) return
    this.textLen = this.blockStart + text.length + 2 // trailing '\n\n' join
    const clamp = (rs: [number, number][]) =>
      rs
        .map(([a, b]) => [a, Math.min(b, text.length)] as [number, number])
        .filter(([a, b]) => b > a)
    const b = clamp(this.bMarks)
    this.bMarks = []
    const i = clamp(this.iMarks)
    this.iMarks = []
    const blk: ReaderBlock = { type, text }
    if (level != null) blk.level = level
    if (b.length || i.length)
      blk.marks = {
        ...(b.length ? { b } : {}),
        ...(i.length ? { i } : {}),
      }
    this.blocks.push(blk)
  }
}
