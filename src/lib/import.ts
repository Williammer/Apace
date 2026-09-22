import { unitLen } from './units'
import { parsePdf } from './parse/pdf'
import { parseEpub, type ParseAsset } from './parse/epub'
import { addBook, db, type Book } from '../db/schema'
import type { ReaderBlock } from '@apace/ds'

export async function importFile(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<Book> {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase()
  let text = ''
  let title: string | null = null
  let toc: { t: string; off: number }[] | undefined
  let blocks: ReaderBlock[] | undefined
  let assets: ParseAsset[] | undefined
  try {
    if (ext === 'pdf') {
      ;({ text, toc, blocks, assets } = await parsePdf(
        await file.arrayBuffer(),
        onProgress,
      ))
    } else if (ext === 'epub') {
      ;({ text, title, toc, blocks, assets } = await parseEpub(
        await file.arrayBuffer(),
        onProgress,
      ))
    } else {
      text = (await file.text()).trim()
      toc = tocFromHeadings(text)
    }
  } catch (e) {
    throw new Error(friendlyError(e, ext))
  }
  if (!text || unitLen(text) < 10)
    throw new Error('未提取到有效文本（可能是扫描版 PDF 或空文档）')
  const book = await addBook({
    title: title || file.name.replace(/\.\w+$/, ''),
    text,
    toc: toParaToc(text, toc),
    blocks,
  })
  // Imported images land in their own store (keeps blobs out of the books table
  // the Library live-queries); the book id is only minted inside addBook
  if (assets?.length)
    await db.book_assets.bulkAdd(
      assets.map((a) => ({ ...a, book_id: book.id })),
    )
  return book
}

// raw character offset -> paragraph index: scan the text line by line, every non-empty line starts the next paragraph (same shape as the Reader's split(/\n+/)).
// The conversion is mandatory: raw space includes blank/doubled newlines and drifts cumulatively against the Reader's paragraph-start space; comparing directly lands in the wrong chapter.
function toParaToc(
  text: string,
  toc: { t: string; off: number }[] | undefined,
): { t: string; para: number }[] | undefined {
  if (!toc?.length) return undefined
  const out: { t: string; para: number }[] = []
  let para = -1,
    pos = 0
  const starts: number[] = [] // start offset of each paragraph in the raw text
  for (const line of text.split('\n')) {
    if (line.trim()) {
      para++
      starts[para] = pos
    }
    pos += line.length + 1
  }
  for (const e of toc) {
    let i = 0
    while (i + 1 < starts.length && starts[i + 1] <= e.off) i++
    out.push({ t: e.t, para: i })
  }
  return out.length >= 2 ? out : undefined
}

// TXT heading detection: standalone 'chapter/section…' lines -> character-offset anchors (>= 2 anchors counts as a TOC)
const CH_RE =
  /^(第[0-9一二三四五六七八九十百千零两]+[章回节卷部篇集]|序章|楔子|引子|尾声|终章|后记|番外|前言|自序|序)[　\s：:．.、]?.{0,28}$/
export function tocFromHeadings(
  text: string,
): { t: string; off: number }[] | undefined {
  const out: { t: string; off: number }[] = []
  let off = 0
  for (const line of text.split('\n')) {
    const s = line.trim()
    if (s && s.length <= 30 && CH_RE.test(s)) out.push({ t: s, off })
    off += line.length + 1
  }
  return out.length >= 2 ? out : undefined
}

// English internal parser errors (e.g. pdfjs "Invalid PDF structure.") must never leak to users verbatim
function friendlyError(e: unknown, ext: string): string {
  const msg = e instanceof Error ? e.message : ''
  if (/[一-鿿]/.test(msg)) return msg // the EPUB parser already speaks Chinese; keep the specific reason
  const raw = e instanceof Error ? `${e.name}: ${msg}` : String(e)
  if (/Password/i.test(raw)) return '文件已加密，暂不支持带密码的文档'
  if (/Invalid PDF|Missing PDF/i.test(raw))
    return '不是有效的 PDF 文件（可能已损坏）'
  if (/zip|central directory|corrupt/i.test(raw))
    return `不是有效的 ${ext.toUpperCase()} 文件`
  console.warn('[import]', raw)
  return '无法读取这个文件，请确认文件完整后重试'
}
