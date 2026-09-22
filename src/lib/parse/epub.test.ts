// @vitest-environment jsdom
// The parse itself needs DOMParser (jsdom); everything else is plain zip + text math.
// This file pins the rich-import contract from specs/research/rich-format-import-for-apace.md:
// blocks DERIVE the text ('\n\n' joins), so text.split(/\n+/) and the block list stay 1:1.
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { parseEpub } from './epub'

const CH1 = `<!DOCTYPE html><html><body>
<h1>第一章</h1>
<p>正文开始，这里有<b>重点强调</b>与<i>斜体注</i>结束。</p>
<blockquote><p>引用他人的一句话。</p></blockquote>
<p>图前段落。</p>
<p><img src="images/pic.png" alt="插图"/></p>
<p><img src="images/big.png" alt="巨图"/></p>
<p>图后<br/>两行。</p>
</body></html>`
const CH2 = `<!DOCTYPE html><html><body>
<h2>第二章</h2>
<p>第二章内容。</p>
<p>甲<b>乙</b> 丙</p>
<p><ruby>漢<rt>かん</rt></ruby>字注音</p>
<pre>保持引用样式的预排版</pre>
</body></html>`

async function fixture(): Promise<ArrayBuffer> {
  const zip = new JSZip()
  zip.file('mimetype', 'application/epub+zip')
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
      <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
    </container>`,
  )
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
      <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>测一本</dc:title></metadata>
      <manifest>
        <item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
        <item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
        <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
        <item id="pic" href="images/pic.png" media-type="image/png"/>
        <item id="big" href="images/big.png" media-type="image/png"/>
      </manifest>
      <spine><itemref idref="c1"/><itemref idref="c2"/></spine>
    </package>`,
  )
  zip.file('OEBPS/ch1.xhtml', CH1)
  zip.file('OEBPS/ch2.xhtml', CH2)
  zip.file(
    'OEBPS/nav.xhtml',
    `<!DOCTYPE html><html><body><nav epub:type="toc"><ol>
      <li><a href="ch1.xhtml">第一章</a></li>
      <li><a href="ch2.xhtml">第二章</a></li>
    </ol></nav></body></html>`,
  )
  zip.file('OEBPS/images/pic.png', 'PNGDATA8')
  // over the 4MB per-image cap: skipped from assets, alt text still kept
  zip.file('OEBPS/images/big.png', new Uint8Array(4 * 1024 * 1024 + 1))
  return zip.generateAsync({ type: 'arraybuffer' })
}

describe('parseEpub (rich blocks)', () => {
  it('derives the text from the blocks; text blocks stay 1:1 with paragraphs', async () => {
    const r = await parseEpub(await fixture())
    expect(r.blocks).toBeDefined()
    const textBlocks = r.blocks!.filter((b) => b.type !== 'img')
    // derivation-by-construction: same join as the parser itself used
    expect(textBlocks.map((b) => b.text).join('\n\n')).toBe(r.text)
    // the Reader's paragraph space (split(/\n+/)) matches the text blocks exactly
    const paras = r.text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
    expect(paras).toEqual(textBlocks.map((b) => b.text))
    expect(paras).toEqual([
      '第一章',
      '正文开始，这里有重点强调与斜体注结束。',
      '引用他人的一句话。',
      '图前段落。',
      '图后',
      '两行。',
      '第二章',
      '第二章内容。',
      '甲乙丙', // the space between CJK runs is source formatting, not content
      '漢字注音', // ruby reading (rt) is annotation, not content
      '保持引用样式的预排版',
    ])
  })

  it('keeps block types, heading levels and mark ranges exact', async () => {
    const r = await parseEpub(await fixture())
    const b = r.blocks!
    expect(b.map((x) => x.type)).toEqual([
      'h',
      'p',
      'quote',
      'p',
      'img',
      'img',
      'p',
      'p',
      'h',
      'p',
      'p',
      'p',
      'quote', // pre -> quote: verse/code keeps the marginal-rule rendering
    ])
    expect(b[0]).toMatchObject({ type: 'h', level: 1, text: '第一章' })
    expect(b[8]).toMatchObject({ type: 'h', level: 2 })
    const marked = b[1]
    expect(marked.marks?.b).toEqual([[8, 12]]) // 重点强调
    expect(marked.marks?.i).toEqual([[13, 16]]) // 斜体注
    expect(marked.text.slice(8, 12)).toBe('重点强调')
    expect(marked.text.slice(13, 16)).toBe('斜体注')
    // bold range survives the CJK space-squeeze intact
    const squeezed = b[10]
    expect(squeezed.text).toBe('甲乙丙')
    expect(squeezed.marks?.b).toEqual([[1, 2]])
  })

  it('stores images as typed blobs once per path, capped, with alt always kept', async () => {
    const r = await parseEpub(await fixture())
    expect(r.assets).toHaveLength(1) // big.png over the cap is skipped
    const [a] = r.assets!
    expect(a.type).toBe('image/png')
    expect(a.data.size).toBe(8)
    const imgs = r.blocks!.filter((x) => x.type === 'img')
    expect(imgs).toHaveLength(2)
    expect(imgs[0]).toMatchObject({ text: '', alt: '插图', asset: a.id })
    expect(imgs[1].asset).toBeUndefined() // over-cap image keeps no asset
  })

  it('anchors the TOC on the derived text offsets', async () => {
    const r = await parseEpub(await fixture())
    expect(r.title).toBe('测一本')
    const ch1Len = r.text.indexOf('第二章') // chapter 2 starts after ch1 + '\n\n'
    expect(r.toc).toEqual([
      { t: '第一章', off: 0 },
      { t: '第二章', off: ch1Len },
    ])
  })
})

// Same-file anchor TOC (the common Chinese-EPUB shape: one big XHTML, nav entries
// point at #fragments) plus a landmarks nav that must NOT leak into the TOC
const ONEFILE = `<!DOCTYPE html><html><body>
<h1 id="top">这是一个超过十六个字符的超长卷标题</h1>
<p>开卷说明。</p>
<h2 id="s1">第一节</h2>
<p>第一节内容。</p>
<h2 id="s2">第二节</h2>
<p>第二节内容。</p>
<h2 id="s3">第三节</h2>
<p>第三节内容。</p>
</body></html>`

async function anchorFixture(): Promise<ArrayBuffer> {
  const zip = new JSZip()
  zip.file('mimetype', 'application/epub+zip')
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
      <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
    </container>`,
  )
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
      <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>单文件多锚点</dc:title></metadata>
      <manifest>
        <item id="c1" href="all.xhtml" media-type="application/xhtml+xml"/>
        <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
      </manifest>
      <spine><itemref idref="c1"/></spine>
    </package>`,
  )
  zip.file('OEBPS/all.xhtml', ONEFILE)
  zip.file(
    'OEBPS/nav.xhtml',
    `<!DOCTYPE html><html><body>
      <nav epub:type="landmarks"><ol><li><a href="all.xhtml#top">开始阅读</a></li></ol></nav>
      <nav epub:type="toc"><ol>
        <li><a href="all.xhtml#s1">第一节</a></li>
        <li><a href="all.xhtml#s2">第二节</a></li>
        <li><a href="all.xhtml#s3">第三节</a></li>
      </ol></nav>
    </body></html>`,
  )
  return zip.generateAsync({ type: 'arraybuffer' })
}

describe('parseEpub (TOC completeness)', () => {
  it('keeps every same-file anchor entry at its own offset (no collapse to the file start)', async () => {
    const r = await parseEpub(await anchorFixture())
    expect(r.toc).toEqual([
      { t: '第一节', off: r.text.indexOf('第一节') },
      { t: '第二节', off: r.text.indexOf('第二节') },
      { t: '第三节', off: r.text.indexOf('第三节') },
    ])
  })

  it('keeps full titles (>16 chars) — the TOC rail ellipsizes at render, not at parse', async () => {
    const zip = new JSZip()
    zip.file('mimetype', 'application/epub+zip')
    zip.file(
      'META-INF/container.xml',
      `<container><rootfile full-path="content.opf"/></container>`,
    )
    zip.file(
      'content.opf',
      `<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
        <manifest>
          <item id="c1" href="a.xhtml" media-type="application/xhtml+xml"/>
          <item id="c2" href="b.xhtml" media-type="application/xhtml+xml"/>
          <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
        </manifest>
        <spine><itemref idref="c1"/><itemref idref="c2"/></spine>
      </package>`,
    )
    const long = '这是一个超过十六个字符的超长章节标题'
    zip.file(
      'a.xhtml',
      `<!DOCTYPE html><html><body><h1>${long}</h1><p>内容一。</p></body></html>`,
    )
    zip.file(
      'b.xhtml',
      `<!DOCTYPE html><html><body><h1>二</h1><p>内容二。</p></body></html>`,
    )
    zip.file(
      'nav.xhtml',
      `<!DOCTYPE html><html><body><nav epub:type="toc"><ol>
        <li><a href="a.xhtml">${long}</a></li>
        <li><a href="b.xhtml">二</a></li>
      </ol></nav></body></html>`,
    )
    const r = await parseEpub(await zip.generateAsync({ type: 'arraybuffer' }))
    expect(r.toc?.[0].t).toBe(long)
  })

  it('resolves NCX (EPUB2) fragment srcs to their own blocks too', async () => {
    const zip = new JSZip()
    zip.file('mimetype', 'application/epub+zip')
    zip.file(
      'META-INF/container.xml',
      `<container><rootfile full-path="content.opf"/></container>`,
    )
    zip.file(
      'content.opf',
      `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0">
        <manifest>
          <item id="c1" href="all.xhtml" media-type="application/xhtml+xml"/>
          <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
        </manifest>
        <spine toc="ncx"><itemref idref="c1"/></spine>
      </package>`,
    )
    zip.file(
      'all.xhtml',
      `<!DOCTYPE html><html><body>
        <h1 id="p1">上篇</h1><p>上篇内容。</p>
        <h1 id="p2">下篇</h1><p>下篇内容。</p>
      </body></html>`,
    )
    zip.file(
      'toc.ncx',
      `<?xml version="1.0"?>
      <ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
        <navMap>
          <navPoint id="n1"><navLabel><text>上篇</text></navLabel><content src="all.xhtml#p1"/></navPoint>
          <navPoint id="n2"><navLabel><text>下篇</text></navLabel><content src="all.xhtml#p2"/></navPoint>
        </navMap>
      </ncx>`,
    )
    const r = await parseEpub(await zip.generateAsync({ type: 'arraybuffer' }))
    expect(r.toc).toEqual([
      { t: '上篇', off: r.text.indexOf('上篇') },
      { t: '下篇', off: r.text.indexOf('下篇') },
    ])
  })
})
