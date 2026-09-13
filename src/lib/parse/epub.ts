import JSZip from 'jszip'

type TocEntry = { t: string; off: number }

// EPUB → 纯文本 + 目录锚点：JSZip 手写 OPF/spine 解析（不用 epub.js）
// toc.off = 该 spine 文件在最终拼接文本中的起始字符偏移（Reader 侧按「最后一段起点 ≤ off」落段）
export async function parseEpub(buf: ArrayBuffer, onProgress?: (msg: string) => void): Promise<{ text: string; title: string | null; toc?: TocEntry[] }> {
  const zip = await JSZip.loadAsync(buf)
  onProgress?.('解析 EPUB 目录…')
  const containerXml = await zip.file('META-INF/container.xml')?.async('string')
  if (!containerXml) throw new Error('EPUB 缺少 container.xml')
  const container = new DOMParser().parseFromString(containerXml, 'application/xml')
  const opfPath = container.querySelector('rootfile')?.getAttribute('full-path')
  if (!opfPath) throw new Error('EPUB 缺少 OPF 路径')
  const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : ''
  const opfFile = zip.file(opfPath)
  if (!opfFile) throw new Error('EPUB 缺少 OPF 文件')
  const opf = new DOMParser().parseFromString(await opfFile.async('string'), 'application/xml')
  const titleEl = [...opf.getElementsByTagName('*')].find(n => n.localName === 'title')
  const man = new Map<string, { href: string; properties: string }>()
  for (const it of opf.querySelectorAll('manifest > item')) {
    man.set(it.getAttribute('id') ?? '', { href: it.getAttribute('href') ?? '', properties: it.getAttribute('properties') ?? '' })
  }
  const spineEl = opf.querySelector('spine')
  const spine = [...opf.querySelectorAll('spine > itemref')]
    .map(r => man.get(r.getAttribute('idref') ?? '')?.href)
    .filter((href): href is string => !!href)

  const norm = (href: string, fromDir: string) =>
    decodeURIComponent(new URL(href, 'file:///' + fromDir).pathname.slice(1)).replace(/^\.\//, '')

  const parts: string[] = []
  const partOff = new Map<string, number>()  // 规范化路径 → 拼接文本中的偏移
  let acc = 0
  let n = 0
  for (const href of spine) {
    const path = norm(href, base)
    const f = zip.file(path) ?? zip.file(path.replace(/^\.\//, ''))
    if (!f) continue
    if (++n % 3 === 0) onProgress?.(`解析 EPUB 第 ${n} 章…`)
    const html = new DOMParser().parseFromString(await f.async('string'), 'text/html')
    const out: string[] = []
    xtext(html.body ?? html.documentElement, out)
    const t = out.join('').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n\n').trim()
    if (t) {
      if (!partOff.has(path)) partOff.set(path, acc)
      parts.push(t)
      acc += t.length + 2  // '\n\n'.length
    }
  }
  const text = parts.join('\n\n')

  // 目录：EPUB3 nav 页（manifest properties 含 nav）优先，EPUB2 NCX 兜底
  let toc: TocEntry[] | undefined
  const navItem = [...man.values()].find(m => /\bnav\b/.test(m.properties))
  if (navItem?.href) {
    const navPath = norm(navItem.href, base)
    const f = zip.file(navPath)
    if (f) {
      const navDir = navPath.includes('/') ? navPath.slice(0, navPath.lastIndexOf('/') + 1) : ''
      const doc = new DOMParser().parseFromString(await f.async('string'), 'text/html')
      toc = pickAnchors([...doc.querySelectorAll('a[href]')].map(a => ({
        t: (a.textContent ?? '').trim(),
        href: norm(a.getAttribute('href') ?? '', navDir),
      })), partOff)
    }
  }
  if (!toc) {
    const ncxId = spineEl?.getAttribute('toc')
    const ncxHref = ncxId ? man.get(ncxId)?.href : [...man.values()].find(m => /\.ncx$/i.test(m.href))?.href
    if (ncxHref) {
      const ncxPath = norm(ncxHref, base)
      const f = zip.file(ncxPath)
      if (f) {
        const ncxDir = ncxPath.includes('/') ? ncxPath.slice(0, ncxPath.lastIndexOf('/') + 1) : ''
        const doc = new DOMParser().parseFromString(await f.async('string'), 'application/xml')
        toc = pickAnchors([...doc.querySelectorAll('navPoint')].map(p => ({
          t: p.querySelector('navLabel text')?.textContent?.trim() ?? '',
          href: norm(p.querySelector('content')?.getAttribute('src') ?? '', ncxDir),
        })), partOff)
      }
    }
  }
  return { text, title: titleEl?.textContent?.trim() || null, toc }
}

// href → spine 偏移查表；过滤空标题/未命中项与同偏移重复（封面页等多个锚点指向同一文件）
function pickAnchors(items: { t: string; href: string }[], partOff: Map<string, number>): TocEntry[] | undefined {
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

// XHTML → 纯文本（块级元素产生换行）
function xtext(el: Element, out: string[]): void {
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 3) { out.push(n.nodeValue ?? ''); continue }
    if (n.nodeType !== 1) continue
    const tag = (n as Element).tagName
    if (/^(SCRIPT|STYLE|HEAD|SVG)$/.test(tag)) continue
    if (tag === 'BR') { out.push('\n'); continue }
    const block = /^(P|DIV|SECTION|ARTICLE|H[1-6]|LI|BLOCKQUOTE|PRE|FIGCAPTION|TR|UL|OL|DL|DD|DT|TABLE|HEADER|FOOTER|ASIDE|MAIN)$/.test(tag)
    if (block) out.push('\n')
    xtext(n as Element, out)
    if (block) out.push('\n')
  }
}
