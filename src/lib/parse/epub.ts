import JSZip from 'jszip'

type TocEntry = { t: string; off: number }

// EPUB -> plain text + TOC anchors: hand-written OPF/spine parsing with JSZip (no epub.js)
// toc.off = the spine file's start character offset in the final concatenated text (the Reader lands on the last paragraph whose start <= off)
export async function parseEpub(
  buf: ArrayBuffer,
  onProgress?: (msg: string) => void,
): Promise<{ text: string; title: string | null; toc?: TocEntry[] }> {
  const zip = await JSZip.loadAsync(buf)
  onProgress?.('解析 EPUB 目录…')
  const containerXml = await zip.file('META-INF/container.xml')?.async('string')
  if (!containerXml) throw new Error('EPUB 缺少 container.xml')
  const container = new DOMParser().parseFromString(
    containerXml,
    'application/xml',
  )
  const opfPath = container.querySelector('rootfile')?.getAttribute('full-path')
  if (!opfPath) throw new Error('EPUB 缺少 OPF 路径')
  const base = opfPath.includes('/')
    ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1)
    : ''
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
  const spineEl = opf.querySelector('spine')
  const spine = [...opf.querySelectorAll('spine > itemref')]
    .map((r) => man.get(r.getAttribute('idref') ?? '')?.href)
    .filter((href): href is string => !!href)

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
      return { path, s: await f.async('string') }
    }),
  )
  const parts: string[] = []
  const partOff = new Map<string, number>() // normalized path -> offset in the concatenated text
  let acc = 0
  let n = 0
  for (const e of entries) {
    if (!e) continue
    if (++n % 3 === 0) onProgress?.(`解析 EPUB 第 ${n} 章…`)
    const html = new DOMParser().parseFromString(e.s, 'text/html')
    const out: string[] = []
    xtext(html.body ?? html.documentElement, out)
    const t = out
      .join('')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{2,}/g, '\n\n')
      .trim()
    if (t) {
      if (!partOff.has(e.path)) partOff.set(e.path, acc)
      parts.push(t)
      acc += t.length + 2 // '\n\n'.length
    }
  }
  const text = parts.join('\n\n')

  // TOC: EPUB3 nav page (manifest properties includes nav) first, EPUB2 NCX as fallback
  let toc: TocEntry[] | undefined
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
      toc = pickAnchors(
        [...doc.querySelectorAll('a[href]')].map((a) => ({
          t: (a.textContent ?? '').trim(),
          href: norm(a.getAttribute('href') ?? '', navDir),
        })),
        partOff,
      )
    }
  }
  if (!toc) {
    const ncxId = spineEl?.getAttribute('toc')
    const ncxHref = ncxId
      ? man.get(ncxId)?.href
      : [...man.values()].find((m) => /\.ncx$/i.test(m.href))?.href
    if (ncxHref) {
      const ncxPath = norm(ncxHref, base)
      const f = zip.file(ncxPath)
      if (f) {
        const ncxDir = ncxPath.includes('/')
          ? ncxPath.slice(0, ncxPath.lastIndexOf('/') + 1)
          : ''
        const doc = new DOMParser().parseFromString(
          await f.async('string'),
          'application/xml',
        )
        toc = pickAnchors(
          [...doc.querySelectorAll('navPoint')].map((p) => ({
            t: p.querySelector('navLabel text')?.textContent?.trim() ?? '',
            href: norm(
              p.querySelector('content')?.getAttribute('src') ?? '',
              ncxDir,
            ),
          })),
          partOff,
        )
      }
    }
  }
  return { text, title: titleEl?.textContent?.trim() || null, toc }
}

// href -> spine offset lookup; filters empty titles / misses / duplicate offsets (cover pages etc. pointing at the same file)
function pickAnchors(
  items: { t: string; href: string }[],
  partOff: Map<string, number>,
): TocEntry[] | undefined {
  const out: TocEntry[] = []
  const seen = new Set<number>()
  for (const it of items) {
    if (!it.t) continue
    const off = partOff.get(it.href)
    if (off == null || seen.has(off)) continue
    seen.add(off)
    out.push({ t: it.t.slice(0, 16), off })
  }
  return out.length >= 2 ? out : undefined
}

// XHTML -> plain text (block-level elements produce line breaks)
function xtext(el: Element, out: string[]): void {
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 3) {
      out.push(n.nodeValue ?? '')
      continue
    }
    if (n.nodeType !== 1) continue
    const tag = (n as Element).tagName
    if (/^(SCRIPT|STYLE|HEAD|SVG)$/.test(tag)) continue
    if (tag === 'BR') {
      out.push('\n')
      continue
    }
    const block =
      /^(P|DIV|SECTION|ARTICLE|H[1-6]|LI|BLOCKQUOTE|PRE|FIGCAPTION|TR|UL|OL|DL|DD|DT|TABLE|HEADER|FOOTER|ASIDE|MAIN)$/.test(
        tag,
      )
    if (block) out.push('\n')
    xtext(n as Element, out)
    if (block) out.push('\n')
  }
}
