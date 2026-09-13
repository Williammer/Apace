import { unitLen } from './units'
import { parsePdf } from './parse/pdf'
import { parseEpub } from './parse/epub'
import { addBook, type Book } from '../db/schema'

export async function importFile(file: File, onProgress?: (msg: string) => void): Promise<Book> {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase()
  let text = ''
  let title: string | null = null
  let toc: { t: string; off: number }[] | undefined
  try {
    if (ext === 'pdf') {
      ({ text, toc } = await parsePdf(await file.arrayBuffer(), onProgress))
    } else if (ext === 'epub') {
      ({ text, title, toc } = await parseEpub(await file.arrayBuffer(), onProgress))
    } else {
      text = (await file.text()).trim()
      toc = tocFromHeadings(text)
    }
  } catch (e) {
    throw new Error(friendlyError(e, ext))
  }
  if (!text || unitLen(text) < 10) throw new Error('未提取到有效文本（可能是扫描版 PDF 或空文档）')
  return addBook({ title: title || file.name.replace(/\.\w+$/, ''), text, toc: toParaToc(text, toc) })
}

// raw 字符偏移 → 段落序号：按行扫原文，非空行即下一段（与 Reader 的 split(/\n+/) 同构）。
// 必须换算：raw 空间含空行/双换行，与 Reader 段落起点空间有累积漂移，直接比较会错章。
function toParaToc(text: string, toc: { t: string; off: number }[] | undefined): { t: string; para: number }[] | undefined {
  if (!toc?.length) return undefined
  const out: { t: string; para: number }[] = []
  let para = -1, pos = 0
  const starts: number[] = []  // 每段在原文中的起点
  for (const line of text.split('\n')) {
    if (line.trim()) { para++; starts[para] = pos }
    pos += line.length + 1
  }
  for (const e of toc) {
    let i = 0
    while (i + 1 < starts.length && starts[i + 1] <= e.off) i++
    out.push({ t: e.t, para: i })
  }
  return out.length >= 2 ? out : undefined
}

// TXT 章节题式探测：独立成行的「第X章/回/节…」等行 → 字符偏移锚点（≥2 条才算有目录）
const CH_RE = /^(第[0-9一二三四五六七八九十百千零两]+[章回节卷部篇集]|序章|楔子|引子|尾声|终章|后记|番外|前言|自序|序)[　\s：:．.、]?.{0,28}$/
function tocFromHeadings(text: string): { t: string; off: number }[] | undefined {
  const out: { t: string; off: number }[] = []
  let off = 0
  for (const line of text.split('\n')) {
    const s = line.trim()
    if (s && s.length <= 30 && CH_RE.test(s)) out.push({ t: s.slice(0, 16), off })
    off += line.length + 1
  }
  return out.length >= 2 ? out : undefined
}

// 解析器的英文内部错误（如 pdfjs 的 "Invalid PDF structure."）不得原样漏到用户面前
function friendlyError(e: unknown, ext: string): string {
  const msg = e instanceof Error ? e.message : ''
  if (/[一-鿿]/.test(msg)) return msg // EPUB 解析器自带中文信息，保留具体原因
  const raw = e instanceof Error ? `${e.name}: ${msg}` : String(e)
  if (/Password/i.test(raw)) return '文件已加密，暂不支持带密码的文档'
  if (/Invalid PDF|Missing PDF/i.test(raw)) return '不是有效的 PDF 文件（可能已损坏）'
  if (/zip|central directory|corrupt/i.test(raw)) return `不是有效的 ${ext.toUpperCase()} 文件`
  console.warn('[import]', raw)
  return '无法读取这个文件，请确认文件完整后重试'
}
