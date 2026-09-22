# Can Apace preserve rich formatting (images, bold, quotes) when importing PDF/EPUB?

Date: 2026-09-19
Question (from user): "导入的pdf/epub解析后的内容和格式、需要还原原文档中的图、字加粗的格式、引用格式等有助于阅读和理解的。请深入调研、研究可能的支持方案"

## TL;DR

**Do it in three phases: EPUB rich first (cheap, high fidelity), PDF font-metric emphasis + images second (heuristic, degraded), tagged-PDF StructTree never-promise (too rare). Keep `Book.text` as the single trainer source of truth and store rich `blocks` alongside it — nothing downstream (starts[], unit_offset, quiz, toc, blockify/lineify) changes.** EPUB is natively XHTML, so Apace's own parser (`src/lib/parse/epub.ts`, already walks the DOM) can keep a whitelisted block structure with bold/italic marks and images with **zero new runtime dependencies** — blocks are stored as data and rendered through React, never injected as HTML strings, so no sanitizer is needed. PDF is fundamentally a print-layout format: images are recoverable with today's pdfjs-dist, but emphasis detection is weaker than the folklore suggests — the shipped `getTextContent().styles` map carries only `serif/sans-serif/monospace` and **no bold/italic signal** (verified in the installed v6.3.289 worker source); the realistic signals are font size + serif→sans family switch (which happens to map well onto 中文 宋体/黑体 heading convention), plus an optional `commonObjs` font-flag spike. mupdf.js has dramatically better structured-text extraction but is **AGPL-3.0 — unusable for a closed-source app without a commercial Artifex license**.

## What today's import actually drops (grounding)

- `src/lib/parse/pdf.ts` — `page.getTextContent()` default options; items clustered into rows by `transform[5]` (y) then x-sorted; per-page lines joined `\n`, pages joined `\n\n`. Dropped: every `styles` entry, item width/height, `hasEOL`, marked content, structure tree, images, annotations.
- `src/lib/parse/epub.ts` — `xtext()` walks the XHTML DOM and emits text only; block tags become `\n`. Dropped: `<strong>/<em>/<b>/<i>`, `<blockquote>` distinction, `<img>`, `<ruby>`, links. (The whitelist regex at line 169 already *recognizes* these tags — it just flattens them.)
- Consumers that constrain any redesign: `Reader.tsx` derives `paras = text.split(/\n+/)` and `starts[]` char offsets (progress, `trainFromPara`, quiz slice all anchor on `book.text.slice(0, off)`); `units.ts` `paraUnitOffset` splits the same `/\n+/`; `session.ts` `blockify/lineify` split `/\n{2,}/`; `src/stage/render.ts` splits steps back on `\n\n`. The trainer is and should remain a **plain-text + offset contract** — this is what makes RSVP/blackout fast, and it is also what makes the additive `blocks` design safe.

## 1. PDF: what is actually obtainable in-browser

### 1.1 `getTextContent()` — the styles map is thinner than assumed

All of the following verified against the **installed** `pdfjs-dist@6.3.289` (`node_modules/pdfjs-dist/types/src/display/api.d.ts` + `build/pdf.worker.min.mjs`; package declared `^6.2.108`, lockfile resolved 6.3.289):

- `TextItem = {str, dir, transform, width, height, fontName, hasEOL}`; `styles` is a map keyed by `fontName` → `TextStyle = {ascent, descent, vertical, fontFamily}` ([types, api.d.ts:312-378](https://github.com/mozilla/pdf.js/blob/master/types/src/display/api.d.ts)). **No weight, no style, no original font name.**
- Worker source confirms `fontFamily` is literally `font.fallbackName`, which the font class computes as one of exactly `"serif" | "sans-serif" | "monospace"` (`isSerifFont(e) ? "serif" : "sans-serif"` / `isMonospace → "monospace"` in `pdf.worker.min.mjs`; same construction documented in [pdf.js api docs](https://mozilla.github.io/pdf.js/api/)). So the styles map **cannot** tell bold from regular — a widespread misconception.
- `getTextContentParameters` in v6 are only `includeMarkedContent` and `disableNormalization`. **`disableCombineTextItems` no longer exists** (0 occurrences of `combineTextItems` in the v6 build and types) — the option the user asked about was removed in the 4.x/5.x line; if you need item-level granularity you now get it by default, and the trade-off discussion is moot. Marked-content items (`beginMarkedContent`/`endMarkedContent`, with an `id`) appear in `items` when `includeMarkedContent: true`; they carry no tag names, only IDs ([api.d.ts:346-357](https://github.com/mozilla/pdf.js/blob/master/types/src/display/api.d.ts)) — useful for boundary detection, not for semantics.
- Where pdf.js *does* know bold/italic: `page.commonObjs` (public field on `PDFPageProxy`, [api.d.ts:1458](https://github.com/mozilla/pdf.js/blob/master/types/src/display/api.d.ts)) holds `FontFaceObject`s exposing `.bold`, `.italic`, `.name` (original PDF font name) getters (verified in `build/pdf.mjs:8156+`, `FontFaceObject`; getters read `#fontData.bold/.italic`). Population timing **settled by a local spike** (2026-09-19, installed v6.3.289 legacy build, hand-built PDF with Helvetica / Helvetica-Bold / Helvetica-Oblique runs): after a text-only `getTextContent()`, `commonObjs.get(fontName)` throws *"Requesting object that isn't resolved yet"* for every font — **text extraction alone does not populate fonts**. After one `page.getOperatorList()` call (no rendering), the same lookups resolve exactly: `g_…_f1 → {name: Helvetica, bold: false, italic: false}`, `f2 → {name: Helvetica-Bold, bold: true}`, `f3 → {name: Helvetica-Oblique, italic: true}`. Practical consequence: Phase 2 needs a `getOperatorList()` pass anyway to extract images — **one operator-list pass yields font flags and image objects together**; a text-only fast path can still fall back to size+family heuristics. Caveats that remain: (a) undocumented-but-public field (`PDFObjects` stores entries in a private `#objs` Map — probe via `.get(id)`, not `._objs`); (b) the worker's own `bold` is computed as a name regex — `this.bold = /bold/i.test(name)` (worker source) — so a font named `STZhongsong` with heavy strokes reads as not-bold; (c) `getOperatorList()` is heavier than `getTextContent()` (it also decodes referenced images) — acceptable at import time, not per-tick.

**Verdict for emphasis:** headings via font **size** (from `transform` scale, already available today) + **serif→sans switch** (from `styles[].fontFamily`, available today) is the reliable core. Bold/italic via `FontFaceObject` is **verified workable with one `getOperatorList()` pass per page** (see spike above); for CJK see the caveat below. Quotes are **not recoverable semantically from untagged PDFs at all** — PDF has no blockquote object; at best indentation/em-dash/“ ”-quote heuristics on the extracted lines.

### 1.2 CJK-specific reliability (the honest caveat)

- 中文排版 convention is heading = 黑体 (sans) vs body = 宋体 (serif). Because `fallbackName` collapses to exactly serif/sans-serif/monospace, the family switch is *detectable* — but it is a convention inference, not a semantic fact: documents that set headings in 宋体加粗 break it (no bold signal in the styles map, see 1.1).
- “Fake bold” via `Tr 2` (fill-then-stroke text rendering mode) is invisible to text extraction: `TextStyle` carries no rendering-mode field (pdf.js implements `TextRenderingMode.FILL_STROKE` only on the rendering path — 11 occurrences in `pdf.mjs`, 0 in the text-extraction output types). ISO 32000-2 §9.3.6 defines the mode; [GNU/Adobe references listed in Sources](#sources).
- pdf.js's own `bold` (name regex, 1.1) and many Chinese PDFs' habit of substituting 黑体 *for* bold mean font-name heuristics have **no primary source that certifies accuracy for CJK** — evidence is thin; treat Phase-2 emphasis as a visibly-degraded enhancement, gate it behind user-visible “推断的格式” labeling, and always fall back gracefully.

### 1.3 Structure tree (tagged PDFs) — great when present, rarely present

`page.getStructTree()` → `StructTreeNode {role, children, …}` with `role` "already mapped if a role map exists in the PDF" ([api.d.ts:519-580](https://github.com/mozilla/pdf.js/blob/master/types/src/display/api.d.ts)); the worker enumerates standard roles `P, L, LI, LBody, Table, TR, TH, TD, Span, Link, Annot` + H1–H6/Figure handled generically (worker source). `StructTreeContent.id` maps nodes back to text-layer content. This gives real headings/lists/figures **for tagged PDFs only**. How common are those? No authoritative percentage exists; the best citable evidence: a CHI '25 (ACM) study summarizing analyses of scientific PDFs finds "fewer than 2.4% of PDFs are fully [accessibility-]compliant" ([Schmitt-Koopmann et al., CHI '25](https://dl.acm.org)) — tagged-but-sloppy is somewhat more common but still a minority. **Verdict: StructTree is a Phase-3 opportunistic path, never a promise.**

### 1.4 Images, reading order, links

- **Images — recoverable.** `page.getOperatorList()` yields `fnArray/argsArray`; image ops verified in the shipped build: `paintImageXObject`, `paintImageXObjectRepeat`, `paintInlineImageXObject`, `paintImageMaskXObject(Group)`. After the operator list resolves, decoded images sit in `page.objs` keyed by the object id (`PDFPageProxy.objs`, [api.d.ts:1459](https://github.com/mozilla/pdf.js/blob/master/types/src/display/api.d.ts)); the [examples/text-only demo](https://github.com/mozilla/pdf.js/blob/master/examples/text-only/index.html) shows the minimal consumption pattern for text. Decode support in-browser (v6 ships WASM decoders, measured locally 2026-09-19): JPEG (native), JPX/JPEG2000 via `wasm/openjpeg.wasm` (246 KB), JBIG2 via `wasm/jbig2.wasm` (102 KB). So scanned-image PDFs aside, embedded figures can be extracted as `ImageBitmap`/compressed data and stored as Blobs.
- **Reading order.** `getTextContent` returns items in content-stream order; pdf.js offers **no layout analysis** (its own text layer positions items, it does not sort them). Apace's existing y/x re-clustering (`parse/pdf.ts:25-45`) is therefore already the right idea; multi-column pages interleave under pure y-sorting and would need x-gap column segmentation (a known, self-contained algorithm to add in Phase 2 if multicol PDFs matter).
- **Links.** `page.getAnnotations({intent})` exists and returns annotation dicts incl. `Link` subtype ([api.d.ts:1501](https://github.com/mozilla/pdf.js/blob/master/types/src/display/api.d.ts)) — usable for internal jumps (PDF `Dest`) later; footnotes-as-links are a low-value Phase-3 nicety.

### 1.5 mupdf.js — the fidelity ceiling Apace cannot reach

[mupdf.js docs](https://mupdfjs.readthedocs.io/en/latest/how-to-guide/page.html): `page.toStructuredText("preserve-spans").asJSON()` yields blocks/lines/spans with bbox **and font `{name, family, weight, style, size}`** — real weight/style flags, better than anything pdf.js text extraction exposes. The project's own FAQ compares the two and concedes pdf.js is "smaller bundle size, more permissive license (Apache 2.0)" ([FAQ](https://mupdfjs.readthedocs.io/en/latest/faq/index.html)). npm `mupdf` 1.28.1 is **AGPL-3.0-or-later**, 13.7 MB unpacked (registry, fetched 2026-09-19). License, quoted from the official FAQ: *"MuPDF.js is available under two licenses: AGPL v3: … If you distribute software using MuPDF.js or provide it as a network service, you must release your source code under AGPL. Commercial License: … Contact Artifex for pricing. The licensing applies to both the JavaScript wrapper and the underlying MuPDF WASM binary."* ([FAQ](https://mupdfjs.readthedocs.io/en/latest/faq/index.html); AGPL terms at [gnu.org](https://www.gnu.org/licenses/agpl-3.0.html)). Apace is a private/closed repo and the app is distributed to browsers — AGPL is disqualifying without a paid Artifex license. **Out.**

### 1.6 Other candidates, briefly

- **unpdf** 1.8.1 (MIT, [npm](https://www.npmjs.com/package/unpdf)) — a serverless-oriented repackaging of pdf.js; adds nothing in-browser that pdfjs-dist doesn't already ship. Skip.
- **pdf-lib** — creation/annotation only, no text extraction. Not applicable.
- **ML / server pipelines** (marker, nougat, pdf2htmlEX): all require Python/GPU/server rendering. Out of scope for a local-first, no-server app by doctrine; even the smallest (pdf2htmlEX via wasm experiments) renders to fixed-position HTML at MBs per book — wrong shape for a reflowable reader. This is the fidelity ceiling no local-first approach crosses cheaply.

## 2. EPUB: natively rich; the question is parse/keep/sanitize

### 2.1 What the spec guarantees (primary quotes)

- RS 3.3 §6.1: *"Reading systems MUST process XHTML content documents … using semantics defined by the [HTML] specification"* — EPUB content is ordinary HTML semantics: `h1-h6`, `strong/em`, `blockquote`, `figure/figcaption`, `ruby` all arrive as real elements ([epub-rs-33](https://www.w3.org/TR/epub-rs-33/)).
- RS 3.3 §3.1: *"If a reading system has a viewport, it MUST support the image core media type resources"*; the EPUB 3.3 core media types are `image/gif, image/jpeg, image/png, image/svg+xml, image/webp` ([epub-33 §3.2](https://www.w3.org/TR/epub-33/), webp per RFC 9649).
- RS 3.3 §6.3: viewport reading systems MUST render XHTML via CSS and MUST support ttf/otf/woff/woff2 fonts ([epub-rs-33 §6.3](https://www.w3.org/TR/epub-rs-33/)).
- Anchoring: EPUB CFI is a referenced IDPF spec ([epub-cfi-20111011](https://idpf.org/epub/linking/cfi/epub-cfi-20111011.html)); Apace already has its own anchor space (`toc.para` paragraph indexes) — CFI adds nothing for a self-contained importer. Skip.

**Conclusion: EPUB rich import is not an extraction problem — it is a whitelist-and-render problem.**

### 2.2 Own parser vs epub.js

[epub.js](https://github.com/futurepress/epub.js): 6,961 stars, 1,189 forks, **517 open issues**, last repo push 2026-03-24 (GitHub API 2026-09-19), but the **last stable npm release 0.3.93 was published 2022-02-16**; the 0.5 line never left alpha (0.5.0-alpha.3, 2023-09-26) ([npm](https://www.npmjs.com/package/epubjs)). BSD-2-Clause. It drags jszip + lodash + core-js + marks-pane + localforage + path-webpack, and it owns rendering (iframe-per-chapter), which is exactly the layer Apace must keep (trainer + DS Reader + offsets). **Effectively dormant and architecturally wrong for Apace — extend the existing 180-line parser instead.**

The existing `parseEpub` already unzips (JSZip 3.10.2, already a dependency), resolves container.xml → OPF → spine, and walks each chapter's DOM with `DOMParser`. The upgrade is to make the walk emit typed blocks instead of bare strings:

- Whitelist: `p, h1-h6, em/strong/i/b, blockquote, ul/ol/li, img/figure/figcaption, a (text only), br, ruby/rb/rt/rp` (ruby is CJK-first-class). Everything else (`span, div, svg, script, style`) flattens as today.
- Inline marks: record bold/italic as `[start, end)` code-unit ranges over the block's plain text — **not** as child HTML. Headings/quotes are block-level types (`h`, `quote`, `li`), so paragraph counting stays trivially aligned.
- The derived `Book.text` is produced by joining block texts with `'\n\n'` — byte-identical in spirit to today's `parts.join('\n\n')`, so `split(/\n+/)`, `split(/\n{2,}/)`, `starts[]`, `toParaToc` all keep working unchanged.

### 2.3 Sanitization: no new dependency needed

Project doctrine makes any new dep an explicit ask, so evaluate honestly:

- **DOMPurify** 3.4.15 (MPL-2.0 OR Apache-2.0, zero deps; `purify.min.js` measured 29.4 KB raw / **10.9 KB gzip** via jsdelivr 2026-09-19; ALLOWED_TAGS/ALLOWED_ATTR + hooks documented in [repo README](https://github.com/cure53/DOMPurify)). The default choice if raw HTML strings were ever injected via `innerHTML`.
- **Browser Sanitizer API** (`Element.setHTML`): shipped Chromium 146+ and Firefox 148+ (Feb 2026) ([web.dev](https://web.dev/blog/new-to-the-web-feb-2026), [caniuse](https://caniuse.com/?search=setHTML)) — but two Chrome bypasses were already published in May 2026 ([slcyber.io, secondary](https://slcyber.io)) and Safari support is not confirmed in the sources found; not baseline yet. Evidence on Safari: thin.
- **Apace's actual shape: sanitization by construction.** The parser never keeps an HTML string — it produces plain data (text + mark ranges + asset ids), and React renders it. The only HTML parsing happens in `DOMParser`, which does not execute scripts or load resources ([MDN DOMParser](https://developer.mozilla.org/en-US/docs/Web/API/DOMParser)). The classic residual vectors die with the whitelist: no `href` survives (links keep text only until a real footnotes feature exists), no `<svg>`/event attrs/style kept at all. **Recommendation: no sanitizer dependency for Phase 1-3.** If a future feature renders stored HTML strings directly, that feature brings the DOMPurify ask with it.

### 2.4 Images → blobs → Dexie

Chapter `src`/`xlink:href` are zip-relative; resolve against the chapter file's directory (same `norm()` helper as the nav), fetch the entry as `ArrayBuffer` via `zip.file(path).async('arraybuffer')`, wrap in `Blob` with the manifest media-type, store in a **separate Dexie store** and hand the Reader `URL.createObjectURL(blob)` (revoke on unmount). IndexedDB stores Blob/File values natively by structured clone ([IndexedDB spec](https://www.w3.org/TR/IndexedDB/)) — no base64 bloat. Quota headroom is large: Chromium allows an origin up to 60% of disk; Firefox best-effort is min(10% of disk, 10 GiB), persistent up to 50% ([MDN quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). One guardrail: skip images above a sane cap (a few MB) and record `alt`/caption regardless, so one bloated art-heavy EPUB can't eat the profile.

## 3. Architecture: blocks beside the text, offsets untouched

### 3.1 Data model (proposal to evaluate)

```ts
interface Block {
  type: 'h' | 'p' | 'quote' | 'li' | 'img'
  level?: 1 | 2 | 3                 // h only
  text: string                      // plain text; '' for img
  marks?: { b?: [number, number][]; i?: [number, number][] } // code-unit ranges over text
  asset?: string                    // img: key into book_assets
  alt?: string
}
interface Book { /* …unchanged… */ blocks?: Block[] }   // absent = today's plain books
```

- **Trainer untouched.** `Book.text` remains the single source for `buildSteps`, `unitLen`, quiz slicing, keyword extraction (`Reader.tsx:46`). Blocks are a parallel render/asset index.
- **Offset map is derivation-by-construction.** Because `text` is *derived* from the blocks (`blocks.map(b => b.text).filter(Boolean).join('\n\n')`) with the same separators today's parsers emit, `toParaToc`, `starts[]`, and `paraUnitOffset` need zero changes; a block's paragraph index is simply its rank among non-empty-text blocks. No stored offset map to drift.
- **CJK/surrogate safety.** All offsets live in one coordinate space: JS string code units (`String.length`/`slice`/`split` — [MDN, UTF-16 code units](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String#utf-16_characters_unicode_code_points_and_grapheme_clusters)). Mark ranges must be computed and consumed in that same space; astral CJK (ext-B, e.g. 𠮷) spans two code units, which is harmless as long as nothing mixes in code-point indexes (render.ts already uses `graphemes()` only for display). One rule to write in a test: ranges never split a surrogate pair.

### 3.2 Storage: inline blocks vs side stores

- `blocks` **inline on the Book record**: proportional to text (a few % overhead), never queried by block, read exactly once per book-open alongside `text`. IndexedDB has no per-column storage; the whole record is written once at import. This is fine.
- **Assets in a separate `book_assets` store** (`'id, book_id'`, Dexie `db.version(2).stores({...})`, additive — old books just have `blocks === undefined`): keeps multi-hundred-KB blobs out of the `books` table that `Library`/`Reader` `useLiveQuery` over, and out of `deleteBookCascade`'s hot path (extend the cascade to the new store).
- Dexie's own performance guidance ("Performance and Best Practices", [dexie.org/docs/Performance](https://dexie.org/docs/Performance)) was **not re-verifiable at research time** — the docs site is now client-rendered and unfetchable from this network; the split-store recommendation above rests on the verifiable IndexedDB spec (whole-record writes, Blob-by-value) rather than that page. Flagging thin evidence rather than citing what couldn't be read.
- Alternative rejected: storing sanitized HTML strings per paragraph. It re-introduces the sanitizer question, makes marks/ranges opaque to the trainer, and buys nothing — the DS Reader renders React nodes either way.

### 3.3 DS Reader: what a blocks variant needs

DS Reader currently renders `string[]` into `<p class="rp">` (`design-system/src/components/Reader.tsx` ParagraphList; styles at `components.css:1571-1588`: `.rplist` serif/2.1lh, `.rp` text-indent 2em). A `RichBlockList` (or an overloaded `items` prop) renders per type: headings at a modest scale (2-3 steps above `cfg.fs` — tokens, no new fonts), `blockquote` with a hairline left border + `--paper-2` tint (reuse `--hair`/`--paper-2` tokens; DESIGN.md doctrine — check `.impeccable/design.json` before adding), `figure` constrained to `min(94vw, cfg.w)` with `figcaption` in muted small text. Keep the same click/index contract (`onParagraphClick(i)`) over *text blocks*, and figure elements carry `data-para={k}` so `Reader.tsx`'s `art.children` offset walk (`onScroll`, `step`) resolves the paragraph anchor instead of raw child index — this is the **only** place images cost the Reader route anything, and text-only rich (h/quote/marks) doesn't even need it (1:1 children↔paragraphs preserved).

## 4. Library comparison (fetched 2026-09-19)

| Candidate | Role | License | Last stable release | Size (measured) | Verdict |
|---|---|---|---|---|---|
| pdfjs-dist 6.3.289 (installed) | PDF text + images + structTree | Apache-2.0 | current | worker 1.27 MB + jpx/jbig2 wasm 246/102 KB (lazy) | Keep; Phase 2/3 on this |
| mupdf (mupdf.js) 1.28.1 | High-fidelity PDF SText/HTML | **AGPL-3.0** (+commercial) | 1.28.1 | 13.7 MB unpacked | **Out** (license) |
| epub.js 0.3.93 | Whole EPUB RS framework | BSD-2-Clause | **2022-02-16** (alpha 2023-09) | +5 transitive deps | **Out** (dormant, owns rendering) |
| DOMPurify 3.4.15 | HTML sanitizer | MPL-2.0 OR Apache-2.0 | current | 29.4 KB / 10.9 KB gzip | Not needed (render-from-data) |
| JSZip 3.10.2 (installed) | EPUB unzip | MIT OR GPL-3.0 | current | already shipping | Keep (reused for image entries) |
| fflate 0.8.3 | zip alternative | MIT | current | smaller, 0 deps | Skip (swap buys nothing here) |
| Sanitizer API (browser) | native sanitize | n/a | Chromium 146+/FF 148+, not baseline | 0 KB | Skip (not baseline; bypass history) |

## 5. Recommendation: three phases

**Phase 1a — EPUB text-rich (highest value/effort, ship first).**
Files: `src/lib/parse/epub.ts` (whitelist walk → blocks + marks; `xtext` logic becomes the shared text core), `src/lib/import.ts` (thread `blocks` through `addBook`), `src/db/schema.ts` (`Book.blocks?`, no store change), `design-system/src/components/Reader.tsx` + `components.css` (heading/quote/marks rendering, token-based), `src/routes/Reader.tsx` (pass blocks; `paras`/`starts` math untouched). Add a unit test pinning `blocks→text` derivation equality with today's output on a fixture EPUB. ~2-3 days.

**Phase 1b — EPUB images.**
Files: `epub.ts` (resolve zip-relative src → Blob), `schema.ts` (`db.version(2)` + `book_assets` store, extend `deleteBookCascade`), `Reader.tsx` (`data-para` anchor in `onScroll`/`step`), DS `figure` styles. Size cap per image. ~2 days.

**Phase 2 — PDF font-metric emphasis + images (degraded but useful, labeled as inferred).**
Files: `src/lib/parse/pdf.ts` (capture per-item size/family during the existing clustering; heading = size ≥ 1.15× body-mode && short line; emphasis runs from `FontFaceObject.bold/.italic` — **the population spike is settled**: one `getOperatorList()` pass per page populates `commonObjs` for every font the text items reference, and that same pass is what extracts images, so fonts+figures ride one channel; text-only fallback = size+family), DS figure reuse, Trainer untouched. Test against a small bilingual corpus incl. 宋体/黑体 documents. ~3-5 days incl. corpus.

**Phase 3 — tagged-PDF StructTree (opportunistic, never promised).**
Same file (`parse/pdf.ts`): when `getStructTree()` returns a non-trivial tree, prefer roles (H1-6/P/Figure/L) over Phase-2 heuristics and merge text-layer ids to spans. Low ROI (<~few % of PDFs) — do it only when a real user file demands it.

Explicitly out: mupdf.js (AGPL), epub.js (dormant + architectural mismatch), any server/ML pipeline (marker/nougant/pdf2htmlEX — violates local-first), CFI (own anchor space suffices).

## Risks / claims to double-check

1. **`commonObjs` font flags after text-only extraction — RESOLVED by local spike (2026-09-19).** Text-only `getTextContent()` does *not* populate font objects (`commonObjs.get` throws "isn't resolved yet"); one `getOperatorList()` pass resolves them with exact `.name/.bold/.italic` (Helvetica-Bold → `bold: true`, Helvetica-Oblique → `italic: true`). The Phase-2 recipe is therefore: `getOperatorList()` once per page, read font flags from `commonObjs`, images from `page.objs` — one channel for both. Remaining CJK caveat: the worker's `bold` is a `/bold/i` name regex, so Chinese fonts that encode weight in the family name (黑体 substitution) don't register; size+family-switch heuristics remain the CJK backbone.
2. **Dexie performance page uncited** — the "don't bloat tables" guidance is invoked by convention but the page could not be re-read today (client-rendered site); the split-store decision is justified from the IndexedDB spec instead.
3. **Tagged-PDF prevalence** — the only citable number (<2.4% *fully accessible* scientific PDFs, CHI '25) is about full accessibility, not mere tag presence; treat "most PDFs are untagged" as well-supported directionally, not as a measured percentage.

## Sources

- pdf.js (primary, installed v6.3.289): `node_modules/pdfjs-dist/{package.json, types/src/display/api.d.ts, build/pdf.mjs, build/pdf.worker.min.mjs, wasm/}` — TextItem/TextStyle shapes, StructTreeNode, getOperatorList/objs/commonObjs, FontFaceObject getters, `fontFamily=fallbackName`, `bold=/bold/i` regex, image op names, wasm decoder files and sizes (measured 2026-09-19)
- pdf.js (primary, upstream): https://github.com/mozilla/pdf.js — [api docs](https://mozilla.github.io/pdf.js/api/), [examples/text-only](https://github.com/mozilla/pdf.js/blob/master/examples/text-only/index.html)
- mupdf.js (primary): https://mupdfjs.readthedocs.io/en/latest/how-to-guide/page.html (StructuredText JSON with font weight/style), https://mupdfjs.readthedocs.io/en/latest/faq/index.html (dual-license quote, pdf.js comparison), https://www.npmjs.com/package/mupdf (1.28.1, AGPL-3.0-or-later, 13.7 MB), https://www.gnu.org/licenses/agpl-3.0.html
- EPUB specs (primary): https://www.w3.org/TR/epub-33/ (§3.2 core media types incl. image/webp), https://www.w3.org/TR/epub-rs-33/ (§3.1 image CMT MUST, §6.1 XHTML MUST, §6.3 CSS/fonts MUST), https://idpf.org/epub/linking/cfi/epub-cfi-20111011.html (CFI)
- epub.js: https://github.com/futurepress/epub.js + GitHub API (6,961 stars, 517 open issues, pushed 2026-03-24), https://www.npmjs.com/package/epubjs (0.3.93 @ 2022-02-16, BSD-2-Clause, deps)
- DOMPurify: https://github.com/cure53/DOMPurify (config/hooks), npm registry 3.4.15 (MPL-2.0 OR Apache-2.0), size measured from https://cdn.jsdelivr.net/npm/dompurify@3.4.15/dist/purify.min.js
- Sanitizer API: https://web.dev/blog/new-to-the-web-feb-2026 (Firefox 148), https://caniuse.com/?search=setHTML (Chromium 146+), https://wicg.github.io/sanitizer-api/ ; secondary: https://slcyber.io (Chrome bypasses, 2026-05)
- Storage (primary): https://www.w3.org/TR/IndexedDB/ (structured-clone values incl. Blob; multiEntry), https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria (Chrome 60%/origin; Firefox 10%/10 GiB/50%), https://developer.mozilla.org/en-US/docs/Web/API/DOMParser (no script execution), https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String#utf-16_characters_unicode_code_points_and_grapheme_clusters (UTF-16 code units); Dexie guidance URL https://dexie.org/docs/Performance — unfetchable today, marked thin
- Tagged-PDF prevalence (academic, secondary-strong): Schmitt-Koopmann, Huang, Hutter, Darvishy, "…Step-by-Step PDF Remediation to Improve Tag Accuracy", CHI '25 (ACM), https://dl.acm.org — exact DOI not captured
- Other npm: https://www.npmjs.com/package/unpdf (1.8.1, MIT), https://www.npmjs.com/package/jszip (3.10.2), https://www.npmjs.com/package/fflate (0.8.3)
- Apace local: `src/lib/import.ts`, `src/lib/parse/{pdf,epub}.ts`, `src/db/schema.ts`, `src/routes/Reader.tsx`, `src/lib/{units,session,toc}.ts`, `src/stage/render.ts`, `design-system/src/components/Reader.tsx`, `design-system/src/components.css:1571-1588`, `package.json` (pdfjs-dist ^6.2.108 → resolved 6.3.289, jszip ^3.10.1)
