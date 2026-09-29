# MuPDF-wasm (official `mupdf` npm package) as Apace's in-browser document engine — research notes

Date: 2026-09-29. Scope: facts only, no recommendation. All citations were fetched and verified
during this research session unless marked otherwise. Items marked **INFERENCE** are reasoned,
not sourced; items marked **UNKNOWN** could not be established from primary sources.

## Executive summary

- The official `mupdf` npm package (Artifex, v1.28.1, 2026-09-06, AGPL-3.0-or-later, ~515k
  downloads/week) works in plain browsers with **no SharedArrayBuffer / COOP-COEP / threads**
  — the shipped build is single-threaded, no-SIMD, ESM-only, wasm 10.4 MB raw / 3.5 MB brotli.
- Its "MOBI" support is **classic MOBI/PRC only** (BOOKMOBI/TEXtREAd, None/PalmDoc compression).
  **AZW3/KF8 and HUFF/CDIC-compressed files are NOT supported** — no KF8 code exists in the
  parser. Verified from MuPDF source and by running the shipped artifact locally.
- The shipped npm build **drops XPS and SVG** (disabled at build time), contradicting its own
  README; it does parse PDF, EPUB (2.0 full / 3.0 limited), MOBI-classic, FB2, CBZ, TXT, HTML,
  images (all verified by running the tarball in Node 22).
- Structured text is richer than pdf.js `getTextContent`: per-line/per-char font name, family,
  weight, style, size + bboxes; image blocks with bbox+transform+extractable `Image` objects;
  TOC via `loadOutline()`/`resolveLinkDestination()`. Explicit `.destroy()` discipline is
  mandatory; the wasm heap is grows-only with a hard 2 GB ceiling (first-party issue evidence).
- License is the structural fact: AGPL-3.0 dual-licensed with a paid commercial option; AGPL
  source-disclosure duties trigger on distribution/network-service use, not private local use.
  Alternatives: foliate-js `mobi.js` (MIT) is a complete pure-JS MOBI6+KF8/AZW3 parser;
  PyMuPDF is in Pyodide but costs ~30 MB of runtime; pdfium-wasm is PDF-only.

---

## A. Value / capability gaps

### A1. Input-format matrix of the shipped mupdf npm build

Official claims:

- mupdf.js README "Supported formats": Input = PDF, XPS, EPUB, MOBI, FB2, CBZ, SVG, TXT, JPEG,
  PNG, BMP, GIF, TIFF and other common image formats. [Source: https://github.com/ArtifexSoftware/mupdf.js/blob/master/README.md]
- MuPDF core docs formats list: PDF; XPS and OpenXPS; EPUB (DRM-free 2.0, limited support for
  3.0); Mobipocket (MOBI); FictionBook 2 (FB2); ComicBook (CBZ and CBT); images (TIFF, JPEG,
  PNG, etc.); SVG (a limited subset only). [Source: https://mupdf.readthedocs.io/en/1.28.0/guide/what-is-mupdf.html]
- The WASM build script disables formats by default: `FEATURES=${FEATURES:-brotli=no mujs=no
  extract=no xps=no svg=no}`. [Source: https://github.com/ArtifexSoftware/mupdf/blob/master/platform/wasm/tools/build.sh]

Empirical verification (I downloaded the `mupdf@1.28.1` tarball from npm and ran it in
node v22.22.3; test inputs: hand-built minimal files, JSZip for containers):

| Format | Result on shipped artifact |
|---|---|
| PDF | OK (`format=PDF 1.4`); also repaired a deliberately xref-broken PDF ("trying to repair broken xref") |
| EPUB 3.0 | OK (`format=EPUB`), with warning `unknown epub version: 3.0` |
| MOBI (classic, BOOKMOBI, no compression) | OK (`format=MOBI`, 1 page) |
| TXT | OK (`format=Text`) |
| HTML | OK (`format=HTML5`) |
| FB2 | OK (`format=FictionBook2`) |
| CBZ | OK (`format=zip`) |
| PNG image | OK (`format=Image`) |
| SVG | **FAIL**: "cannot find document handler for file type: 'svg'" |
| XPS | **FAIL**: "cannot find document handler for file type: 'xps'" |

[Source of artifact: https://registry.npmjs.org/mupdf/-/mupdf-1.28.1.tgz — behavior reproduced locally 2026-09-29]

So: the README's format list overstates the shipped build; XPS and SVG are native-only unless
you rebuild with `xps= svg=` enabled (build.sh documents the FEATURE overrides).

### A2. MOBI depth: what "MOBI" means inside MuPDF

From `source/html/mobi.c` and the handler registration in `source/html/html-doc.c`
(mupdf core, master):

- Registered extensions: `mobi`, `prc`, `pdb` — **not** `azw`/`azw3`. MIME:
  `application/x-mobipocket-ebook`. [Source: https://github.com/ArtifexSoftware/mupdf/blob/master/source/html/html-doc.c]
- Content recognition accepts only PalmDB types `BOOKMOBI` or `TEXtREAd` at offset 60
  (confidence 100). [Source: same file]
- Decompression: only `COMPRESSION_NONE (1)` and `COMPRESSION_PALMDOC (2)`; anything else
  (incl. `COMPRESSION_HUFF_CDIC = 17480`) throws `"unknown compression method"`.
  [Source: https://github.com/ArtifexSoftware/mupdf/blob/master/source/html/mobi.c]
- The parser extracts text records into one `index.html` + numbered image records into a tree
  archive; there is **no KF8/K8 code anywhere** (no fdst/skeleton/fragment/RESC handling;
  foliate-js's KF8 header table names exactly those structures). DRM: the encryption field is
  read and skipped without being honored. [Source: mobi.c as above]
- **INFERENCE**: AZW3/KF8 files (even though they also carry `BOOKMOBI`) will not parse
  usefully: their structures are never interpreted and their text is typically HUFF/CDIC
  compressed, which is explicitly rejected. Unencrypted PalmDoc AZW files that are plain
  MOBI-renamed would work, but that is the MOBI-classic case.

分析注记：即 mupdf-js 解决的是「老 MOBI」，不是 Kindle 时代用户手里最多的 AZW3/KF8。

### A3. What pdf.js supports today

- README: "PDF.js is a Portable Document Format (PDF) viewer… general-purpose, web
  standards-based platform for parsing and rendering PDFs" — PDF only as an input format;
  no other container formats documented. [Source: https://github.com/mozilla/pdf.js/blob/master/README.md]
- XFA: pdfjs-dist 6.2.108 (Apace's installed version) ships XFA template support
  (`enableXfa`, `XfaLayer` symbols present in the build; untested here).
  [Source: local inspection of `node_modules/pdfjs-dist/build/pdf.mjs` @6.2.108]
- FAQ documents corruption recovery ("PDF.js will attempt to recover usable PDF data… and
  display the document") and HTTP range-request partial loading.
  [Source: https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions]

### A4. MOBI format landscape (authoritative Amazon statements)

- Amazon KDP: "we previously ended support for MOBI files for reflowable books on August 1,
  2021" and "Effective March 18, 2025, we no longer accept MOBI files" (fixed-layout);
  accepted inputs are EPUB, DOCX, KPF (and JPG for JP horizontal manga).
  [Source: https://kdp.amazon.com/help/topic/GULSQMHU5MNH4EZM]
- Classic MOBI is a proprietary Mobipocket/PalmDB format; MuPDF's own parser cites
  wiki.mobileread.com as the de-facto spec — there is no open standard.
  [Source: mobi.c comments]

分析注记：MOBI 是官方已判死刑的输入格式（Amazon 双阶段停收）。用户侧现存的 Kindle 文件
多为 AZW3/KFX，而 mupdf 恰好不支持 AZW3——「用 mupdf 换 MOBI 支持」的收益集中在旧
MOBI/PRC 存量文件。

### A5. Extraction/rendering API surface of mupdf-js (from shipped `mupdf.d.ts` + docs)

- `Document.openDocument(buffer, magic)`, `countPages()`, `loadPage(n)`, `loadOutline()`,
  `resolveLinkDestination(link)` → `{page, x, y, …}`, `getMetaData("format"/"info:Title"…)`.
  [Source: https://github.com/ArtifexSoftware/mupdf.js/blob/master/README.md and shipped
  `dist/mupdf.d.ts` in the 1.28.1 tarball]
- Structured text: `page.toStructuredText("preserve-spans").asJSON()` returns blocks → lines
  with `font: {name, family, weight, style, size}` + `bbox` per line
  [Source: https://github.com/ArtifexSoftware/mupdf.js/blob/master/docs/how-to-guide/structured-text-example.json];
  `StructuredTextWalker` exposes `onChar(c, origin, font, size, quad, color, bidi)` and
  **`onImageBlock(bbox, transform, image: Image)`** — i.e. positioned image objects in
  reading order, per-char font objects. [Source: shipped `dist/mupdf.d.ts`]
- Low-level equivalent of pdf.js `getOperatorList`: `page.run(device, matrix)` with
  `beginSpan(f, m, wmode, bidi, dir, lang)`, `showGlyph`, `fillImage(image, ctm, alpha)`,
  `fillShade`, etc. [Source: https://github.com/ArtifexSoftware/mupdf.js/blob/master/docs/how-to-guide/page.rst]
- TOC: `loadOutline()` → `OutlineItem {title, uri, open, down, page?}`; `OutlineIterator`
  carries `FLAG_BOLD`/`FLAG_ITALIC`. Anchors are page-number + x/y (`resolveLinkDestination`),
  not character offsets. [Source: shipped `dist/mupdf.d.ts`]
- Rendering: `toPixmap` → canvas `putImageData` exists but is irrelevant for Apace (parse-only);
  also `search()` → Quads. [Source: README]
- Empirical caveat for reflowable inputs: on EPUB/MOBI/TXT the structured-text fonts are
  **synthesized by MuPDF's layout engine** (observed: "Nimbus Roman Regular", size 11 on my
  minimal EPUB/TXT/FB2 tests). stext reports the laid-out result, not original semantics.
  **INFERENCE**: feeding EPUB through mupdf would *lose* the semantic headings/CSS Apace's
  DOM-based EPUB parser gets today, reducing EPUB to font-size heuristics like PDF.

## B. Alternatives

### B1. pdfium compiled to wasm

- pdfium is Chromium's PDF library: PDF input only (`pdfium_test` "supports reading, parsing,
  and rasterizing the pages of a .pdf file"); XFA + JS are *build flags* (`pdf_enable_xfa`,
  `pdf_enable_v8`) usually stripped from wasm builds. [Source: https://pdfium.googlesource.com/pdfium/+/refs/heads/main/README.md]
- License: BSD-3-Clause-style ("Redistribution and use in source and binary forms… Neither the
  name of Google Inc."). [Source: https://github.com/chromium/pdfium LICENSE file]
- Live npm wasm wrappers exist (registry search 2026-09-29): `@embedpdf/pdfium` 2.15.1
  (2026-09-16), `@hyzyla/pdfium` 2.1.13 (2026-05-12), `clawpdf` 0.3.2 ("text extraction and
  page rendering"), `@toeverything/pdfium` 0.1.1, plus native-Node bindings.
  [Source: https://registry.npmjs.org/-/v1/search?text=pdfium]
- Verdict-relevant fact: pdfium gains nothing on MOBI/EPUB — it only re-litigates PDF parsing
  (permissively licensed) and does not address the stated goal.

### B2. Pyodide + PyMuPDF

- PyMuPDF 1.27.2.2 is in the official Pyodide package list (stable 314.0.6).
  [Source: https://pyodide.org/en/stable/usage/packages-in-pyodide.html]
- Measured sizes from the official Pyodide CDN (v314.0.6, fetched 2026-09-29):
  `pymupdf-1.27.2.2-…wasm32.whl` = 17,474,065 B; `pyodide.asm.wasm` = 9,598,218 B;
  `python_stdlib.zip` = 2,545,564 B → ≈ 30 MB download before app code, plus Python
  interpreter startup. [Source: https://cdn.jsdelivr.net/pyodide/v314.0.6/full/ (lock file + HTTP sizes)]
- PyMuPDF is AGPL-3.0 / Artifex commercial dual license.
  [Source: https://pypi.org/pypi/pymupdf/json — "Dual Licensed - GNU AFFERO GPL 3.0 or
  Artifex Commercial License"]
- INFERENCE: technically feasible (pymupdf's MOBI = same MuPDF engine, same classic-MOBI-only
  caveats as A2), but ~30 MB payload and a Python runtime make it strictly worse than the
  native wasm build for the same AGPL code.

### B3. epub.js (futurepress)

- npm: last stable `epubjs` 0.3.93 published 2022-02-16; last publish of any kind
  0.5.0-alpha.3 on 2023-09-26; no release since. [Source: https://registry.npmjs.org/epubjs]
- Repo: not archived, last push 2026-03-24, 517 open issues; npm metadata says BSD-2-Clause,
  GitHub license detection NOASSERTION. [Source: https://api.github.com/repos/futurepress/epub.js]
- It is an EPUB renderer/reader framework, not a MOBI path; no official deprecation statement
  found — report the release cadence as-is.

### B4. Pure-JS MOBI parsers

- npm `mobi`: single version 0.0.1 published 2012-08-19, no license field — abandoned.
  [Source: https://registry.npmjs.org/mobi]
- **foliate-js** (John Factotum, MIT; repo pushed 2026-05-01; package keywords include
  `mobi azw azw3 fb2 cbz`): `mobi.js` is a complete in-browser implementation covering
  MOBI6 (PalmDoc, `filepos` links, `recindex` images, guide TOC) **and KF8/AZW3**
  (HUFF/CDIC decompression, FDST/skeleton/fragment assembly, RESC resources, `kindle:` URIs,
  combo MOBI/KF8 boundary files), plus EXTH metadata, embedded-font deobfuscation, cover
  extraction, NCX TOC. Runtime deps: DOMParser + an `unzlib` callback (repo uses fflate).
  [Source: https://github.com/johnfactotum/foliate-js/blob/master/mobi.js and
  https://github.com/johnfactotum/foliate-js/blob/master/package.json]
- foliate-js is distributed as unversioned ESM (`"version": "0.0.0"`, `"exports":
  {"./*.js": "./*.js"}`) — consumed by vendoring/git-pin, not semver npm releases.
  [Source: package.json as above]

分析注记：foliate-js mobi.js 与 Apace 现有架构同构（自写 JSZip+DOMParser EPUB 解析器），
零 UI 依赖、MIT，恰好补齐 AZW3/KF8 —— 与 mupdf 的能力缺口几乎互补（mupdf 有老 MOBI，
foliate-js 有老 MOBI + KF8）。

### B5. Server-side conversion

Stated without research: any server-side conversion path violates Apace's local-first
principle ("all in your browser, nothing uploaded" — [Source: Apace README.md]). Excluded.

## C. Technical complexity

### C1. Package facts (npm `mupdf`)

- Name note: the official package is `mupdf`; the community `mupdf-js` (hyphenated) is
  deprecated per Artifex. [Source: README + https://github.com/ArtifexSoftware/mupdf.js/blob/master/docs/faq/index.rst]
- Latest 1.28.1, published 2026-09-06; license AGPL-3.0-or-later; unpacked 14,324,000 B,
  11 files. Cadence: 1.26.2 (2025-06), 1.26.4 (2025-07), 1.27.0 (2026-01), 1.28.0 (2026-06),
  1.28.1 (2026-09). [Source: https://registry.npmjs.org/mupdf]
- Downloads: 514,939 last-week; 1,608,758 last-month (2026-09-27). For scale: pdfjs-dist
  32.4M/week, epubjs 124k/week. [Source: https://api.npmjs.org/downloads/point/last-week/mupdf etc.]
- Shipped artifacts (tarball inspection): `dist/mupdf.js` wrapper 103,250 B; `dist/mupdf-wasm.js`
  (Emscripten glue) 28,861 B; `dist/mupdf-wasm.wasm` 10,409,826 B (~9.9 MiB);
  `mupdf-wasm.wasm.br` 3,632,923 B (~3.5 MiB) + `.br` for the JS files. Official FAQ states
  "JavaScript wrapper ~50KB (minified); WebAssembly binary ~8-12MB; brotli ~3-4MB over the
  wire", recommends caching headers and lazy-loading. [Source: tarball +
  https://github.com/ArtifexSoftware/mupdf.js/blob/master/docs/faq/index.rst]
- Module format: ESM-only (`"type": "module"`, single export map entry; built with
  `-sMODULARIZE=1 -sEXPORT_ES6=1 -sFILESYSTEM=0 -sTEXTDECODER=2`). The glue locates the wasm
  via `locateFile`/`import.meta.url` + `fetch` + `instantiateStreaming` (verified by grepping
  the shipped glue). [Source: build.sh + tarball inspection]
- For comparison, Apace's current cost: pdfjs-dist `pdf.min.mjs` 458,705 B +
  `pdf.worker.min.mjs` 1,265,413 B (on-disk in Apace's node_modules; ~1.7 MB before
  compression). [Source: local node_modules/pdfjs-dist@6.2.108]

### C2. API style and memory discipline

- High-level OO wrapper (Document/Page/Pixmap/StructuredText/Device), TypeScript `.d.ts`
  bundled; plus the low-level `Device.run()` operator callback API (see A5).
- Memory: "MuPDF.js uses WebAssembly memory that is not garbage-collected automatically. Call
  `.destroy()` on every object when you are done with it" — README shows try/finally nesting;
  destroy how-to: `page.destroy()`, `document.destroy()`. [Source: README +
  https://github.com/ArtifexSoftware/mupdf.js/blob/master/docs/how-to-guide/destroy.rst]
- First-party leak nuance: issue #161 ("Memory leak in openDocument", closed) — Artifex's
  maintainer explains the wrapper registers a FinalizationRegistry for automatic frees, but
  "V8 [does] not trigger the FinalizationRegistry until it gets to a pause", so under
  sustained open loops the wasm heap grows until it hits the hard limit and the instance is
  bricked ("Cannot enlarge memory, requested … but the limit is 2147483648 bytes").
  [Source: https://github.com/ArtifexSoftware/mupdf.js/issues/161]

### C3. Integration effort against Apace's `src/lib/parse/pdf.ts` (598 lines)

What pdf.ts does today (repo fact): pdf.js `getTextContent` items clustered into lines by y;
rich inference degraded-by-design — headings from font size + serif→sans switch, bold/italic
from font objects via one `getOperatorList()` pass, images from the same operator pass ordered
by operator index, TOC entries anchored at page-start char offsets, 4-page worker pool.
[Source: /Users/shine-ai/Documents/tech/_do_it/speed-reading-docs/Apace/src/lib/parse/pdf.ts]

Mapping to mupdf-js signals (all API facts cited in A5):

| pdf.ts signal today | mupdf-js equivalent |
|---|---|
| heading by font size + family switch | stext line `font.size` + `font.family` (same heuristic possible) |
| bold/italic inferred from font objects | `font.weight` / `font.style` fields directly (e.g. "bold") |
| images by operator-list order + objId dedupe | `onImageBlock(bbox, transform, image)` or `Device.fillImage(image, ctm)` — order + position native |
| TOC at page-start char offsets | `loadOutline()` + `resolveLinkDestination()` gives page numbers; Apace already computes page-start offsets, so mapping page→char-offset is mechanical (INFERENCE) |
| worker offload | single-threaded wasm on the calling thread; Apace would own a Web Worker around it (official Vite example does exactly this) |

**INFERENCE**: the replacement is feasible with equal-or-better signals for PDF; the main new
engineering costs are (1) wasm memory lifetime management across a whole-book parse with
`.destroy()` in finally-blocks, (2) moving parse into an app-owned worker, (3) ~3.5 MB (brotli)
extra first-load payload, and (4) losing pdf.js's separate-worker isolation by default.

### C4. Vite integration

- Official React example config: `worker: { format: "es" }`, `optimizeDeps: { exclude:
  ["mupdf"] }`, ES-module worker entry. [Source: https://github.com/ArtifexSoftware/mupdf.js/blob/master/examples/react/vite.config.mjs]
- Official examples exist for React, Vue, Angular, Electron, Next.js, plain viewers.
  [Source: repo `examples/` directory]

## D. PC/mobile browser requirements

- Threads: the shipped glue contains **no** SharedArrayBuffer / Atomics / pthread /
  crossOriginIsolated references (verified by grep of `dist/mupdf-wasm.js`), and build.sh has
  no `-pthread` flag → the npm build is single-threaded; **no COOP/COEP headers needed**.
  [Source: tarball inspection + https://github.com/ArtifexSoftware/mupdf/blob/master/platform/wasm/tools/build.sh]
  A multi-threaded variant exists in the core build system as a separate target (`OS=wasm-mt`
  adds `-pthread`) but is not what npm ships. [Source: mupdf core Makerrules via repo search;
  secondary — flag: exact Makefile line not directly fetched]
- SIMD: no `-msimd128` in build.sh → SIMD not required by the shipped binary. Fixed-width
  SIMD is phase 5 (shipped everywhere) anyway. [Source: build.sh + https://webassembly.org/features/]
- Exceptions: built with `-fwasm-exceptions` → requires WebAssembly exception-handling
  instructions. The *legacy* EH proposal is now marked "inactive" (superseded by exnref,
  phase 5) on webassembly.org's feature table; the instructions remain implemented. I ran the
  binary successfully under Node 22 (V8). Exact minimum browser versions for legacy EH:
  **UNKNOWN** from primary sources (secondary claims: Chrome 95+, Safari 15.2+, Firefox 100+).
  [Source: build.sh + https://webassembly.org/features/]
- WebAssembly baseline: README requires "all modern versions supporting WebAssembly".
  [Source: README]
- WebKit memory: "In Safari 15.2, the addressable memory for Wasm has been expanded to 4GB."
  [Source: https://webkit.org/blog/12140/new-webkit-features-in-safari-15-2]
  (Pre-15.2 Safari capped wasm addressable memory lower — the same post is the boundary.)
- SharedArrayBuffer availability (context only — mupdf doesn't need it): Safari 15.2+,
  iOS Safari 15.2+, Chrome 68+/91+, Firefox 79+ per caniuse. [Source: https://caniuse.com/sharedarraybuffer]
- Historical iOS 32-bit memory caps: not re-verified here — **UNKNOWN** (pre-2017 era,
  irrelevant to current targets).
- Emscripten toolchain pinned: 4.0.8. [Source: build.sh]

## E. Performance / memory / stability

- Published benchmarks MuPDF-wasm vs pdf.js: **UNKNOWN** — no first-party benchmark exists on
  mupdf.com, artifex.com, the mupdf.js repo/docs, or Mozilla's docs. The only upstream
  comparison is the mupdf.js FAQ, qualitative only: MuPDF.js "fast, accurate rendering;
  better font handling and text extraction" vs pdf.js "pure JavaScript (no WASM dependency);
  smaller bundle size; more permissive license (Apache 2.0)".
  [Source: https://github.com/ArtifexSoftware/mupdf.js/blob/master/docs/faq/index.rst]
- Heap behavior: `-sALLOW_MEMORY_GROWTH=1`, no MAXIMUM_MEMORY set (build.sh). Wasm linear
  memory only grows. First-party evidence of the ceiling: issue #161's error output shows a
  2,147,483,648-byte limit (2 GB) when growth fails, after which the module stays bricked
  until page/process restart. [Source: build.sh + issue #161]
- Stability reports in the tracker (all closed; sampled 2026-09-29; 18 matches for
  leak/memory/crash, 12 open non-PR issues total):
  - #161 Memory leak in `openDocument` (2025-04) — FinalizationRegistry timing; see C2.
  - #179 iPhone Safari out-of-memory in the viewer demo (2025-06) — maintainer suspects
    mobile browsers "running out of memory from too many canvas elements"; canvas/render
    path, not parse. [Source: https://github.com/ArtifexSoftware/mupdf.js/issues/179]
  - #181 RuntimeError: memory access out of bounds on a real 2.6 MB PDF (2025-07) — root
    cause StructTreeRoot stack overflow during search; "Fixed upstream."
  - #183 (wasm_drop_path), #165, #145 — additional out-of-bounds reports, closed.
  - #167/#168 — JS Device crashes (unbalanced calls; invalid color mask), closed.
  [Source: GitHub issue tracker search via api.github.com]
- Robustness counter-signal (my test): the shipped build transparently repaired a
  deliberately xref-broken PDF ("warning: trying to repair broken xref") and parsed it —
  same class of resilience pdf.js is known for.
- pdf.js comparison facts: worker-based (`pdf.worker.js` loaded automatically, exact version
  match required); memory guidance in FAQ (canvas-size math; render only visible pages);
  attempts recovery of corrupted PDFs; supports HTTP range partial fetch.
  [Source: https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions + README]

## F. Licensing (critical)

- MuPDF/mupdf.js: **AGPL-3.0-or-later with commercial dual license**. mupdf docs: AGPL
  "imposes many conditions on users, including the need to release the full source code for
  systems built with it"; commercial license "completely frees users from the complexities
  imposed by the GNU AGPL". The README adds the license "applies to both the JavaScript
  wrapper and the underlying MuPDF WebAssembly binary". npm metadata: AGPL-3.0-or-later.
  [Source: https://mupdf.readthedocs.io/en/1.28.0/license.html +
  README + https://registry.npmjs.org/mupdf]
- AGPL §13 (network provision), verbatim from the license text: "Notwithstanding any other
  provision of this License, if you modify the Program, your modified version must
  prominently offer all users interacting with it remotely through a computer network (if
  your version supports such interaction) an opportunity to receive the Corresponding Source
  of your version…". [Source: https://www.gnu.org/licenses/agpl-3.0.txt]
- Private/internal use: GNU licensing FAQ — "Is making and using multiple copies within one
  organization or company 'distribution'? No, in that case the organization is just making
  the copies for itself… when the organization transfers copies to other organizations or
  individuals, that is distribution." [Source: https://www.gnu.org/licenses/gpl-faq.html#InternalDistribution]
- pdf.js: Apache-2.0. [Source: LICENSE file in pdfjs-dist / https://github.com/mozilla/pdf.js]
- pdfium: BSD-3-Clause-style license. [Source: https://github.com/chromium/pdfium LICENSE]
- PyMuPDF: "Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License" — same AGPL
  question as mupdf. [Source: https://pypi.org/pypi/pymupdf/json]
- foliate-js: MIT. [Source: https://github.com/johnfactotum/foliate-js package.json/LICENSE]
- epub.js: BSD-2-Clause per npm metadata (GitHub detects NOASSERTION). [Source: registry + api]
- Apace's own status: local-first browser app, `"private": true`, "nothing uploaded"
  [Source: Apace README.md + package.json]. Whether Apace is ever *distributed* (public URL,
  store packaging, paid hosting) is the decisive AGPL variable and is a user-requirement
  question, not a research one. 分析注记：纯本地自用=无 AGPL 义务；一旦把站点公开给别人用
  （ conveying the JS/wasm to visitors），AGPL 的源码披露义务即被触发 —— 对闭源分发的
  Apace 而言这是硬约束，Artifex 商业授权是唯一豁免路径。

## Conflicts and unknowns

Conflicts (both sides cited):

1. mupdf.js README lists XPS and SVG as input formats; the shipped npm build rejects both
   ("cannot find document handler") because the build script disables `xps`/`svg` by default.
   README overstates the artifact. (A1)
2. mupdf.js FAQ bundle-size figures (~50 KB JS, 8-12 MB wasm) vs measured tarball (103 KB
   wrapper + 29 KB glue + 10.4 MB wasm) — consistent in magnitude, not exact.
3. Task premise "MuPDF gives MOBI/AZW3 import": half true. Classic MOBI yes; AZW3/KF8 no
   (A2). The complete JS AZW3 path today is foliate-js (B4), not mupdf.

Unknowns (could not establish from primary sources):

- Minimum browser versions for the legacy Wasm exception-handling instructions the binary
  uses (secondary claims only: Chrome 95 / Safari 15.2 / Firefox 100).
- Any first-party performance benchmark MuPDF-wasm vs pdf.js (parse or render).
- Whether MuPDF's MOBI reader handles the image-record path on real books (my handmade test
  file had no images; source says records are copied into a tree archive).
- The exact `-pthread` multi-threaded wasm build's availability/maturity (core build system
  references `wasm-mt`; not shipped on npm; not tested).
- pdf.js XFA rendering quality/coverage in 6.x (symbols present; behavior untested).
- epub.js: no official deprecation statement found; only release-cadence facts reported.
- Apace's distribution model (local-only vs hosted) — decides the AGPL question; flagged as
  user requirement, not researchable.

Verification log (empirical, reproducible): all format tests in A1/C1 run against
`mupdf@1.28.1` tarball (registry.npmjs.org/mupdf/-/mupdf-1.28.1.tgz) under node v22.22.3 on
2026-09-29; grep findings for threads/SIMD/atomics run against the same tarball's
`dist/mupdf-wasm.js`.

---

## G. 综合裁决（双向钢人定稿）

> 本节为决策综合，建立在 A–F 已引用事实 + 附录 A 本地实证之上。三处承载结论的关键引用
> （foliate-js mobi.js 的 KF8 实现与 MIT 许可、Amazon KDP 的 MOBI 弃用日期、mupdf.js #161）
> 已于 2026-09-29 由主会话直接抓取原始文件/页面二次核验，非转述。

### G1. 支持引入 C 的最强论证（steelman PRO）及其证据裁决

| # | 论证 | 裁决（证据） |
|---|---|---|
| P1 | 单引擎覆盖 PDF+EPUB+MOBI+FB2+CBZ，删自维护解析器，长期维护面净减 | **半真**：EPUB 侧是降级——stext 给合成布局字体，h1/h2 语义丢失，Apace 现有 DOM 解析器反而保语义（A5/A6）；MOBI 侧只覆盖经典版（A2） |
| P2 | 解析速度显著更快 | **真但无决策力**：同文件 97ms vs 294ms ≈ 3×（附录 A），两者均远低于 2s 感知门槛；且业界无一方基准（E），本仓库基准是唯一量化来源 |
| P3 | 坏 PDF 修复 + 正统抽取 API + 无 canvas 图片导出 | **真**（A1 xref 修复实测、A5 onImageBlock、内置 PNG/JPEG 编码），但这些 pdf.js 路线已全部具备（本仓 2026-09-28 刚落地并测试） |
| P4 | AGPL 无所谓，Apace 是本地自用 | **条件真**：纯本地自用无义务（F，GNU FAQ）；但这是把未来的分发自由抵押给 Artifex 定价 |

### G2. 反对引入 C 的最强论证（steelman CON）及其证据裁决

| # | 论证 | 裁决（证据） |
|---|---|---|
| C1 | 价值主张空心：要的"MOBI"是 Kindle 时代的 AZW3/KF8，mupdf 源码级无 KF8 代码；经典 MOBI 又是 Amazon 双阶段官方弃用格式（2021-08 + 2025-03-18，KDP 原句已核验） | **成立**（A2 + A4 + 源码验证） |
| C2 | 若真要 MOBI，foliate-js mobi.js 更优：MIT、纯 JS、无 wasm 体积、且覆盖 mupdf 恰好没有的 KF8/AZW3（HUFF/CDIC/FDST/skel/frag/RESC，1238 行，已一手核验） | **成立**（B4 + 复核） |
| C3 | 9.93MB wasm（br 3.46MB）≈ 现全站 gzip 负载（361KB）的 10×，与"本地优先、轻启动"定位冲突 | **成立**（C1 实测 vs 构建产物） |
| C4 | 内存模型更脆：grows-only 2GB 堆，触顶即 brick（#161）；FinalizationRegistry 实战不可靠（官方确认机理 + 本仓实测每本 +17MB GC 不回收）；destroy 纪律是硬要求 | **成立**（C2/E/附录 A 三方印证） |
| C5 | 重写已验证行为：pdf 路线刚修复图片/缝空格，96 测试锚定行为，迁移=白扔验证资产 | **成立**（仓内事实） |
| C6 | wasm EH 指令的最低浏览器版本无权威数据（次级主张 Safari 15.2+/Chrome 95+/FF 100+） | **残余不确定性**，但 Safari 15.2（2021-12）是 WebKit wasm 4GB 的同界线，实践中与"现代浏览器"重合（D） |

### G3. 结论

**不推荐方案 C。** 证据在全部六个决策点上同向收敛：

1. **D1 价值**：C 的独占增量收敛为「经典 MOBI/PRC + FB2 + CBZ + 更快」，而核心动机"MOBI 导入"
   被证据掏空——mupdf 不支持 AZW3/KF8，经典 MOBI 又是官方弃用格式。
2. **D2 替代**：真正的 MOBI 需求（含 AZW3/KF8）由 **foliate-js mobi.js**（MIT、~1240 行、与
   Apace 自写 EPUB 解析器同构、可 vendor）以数量级更低的成本满足。
3. **D3-D5 成本**：10× 体积膨胀 + AGPL 悬顶 + grows-only 堆 + destroy 纪律 + 重写验证资产，
   换取的性能（3×，均低于感知门槛）不构成理由。
4. **D6 许可证**：今天无义务 ≠ 明天无义务；一旦公开部署触发 AGPL 源码披露，唯一豁免是
   Artifex 商业授权（价格未公开）。pdf.js（Apache-2.0）无此结构风险。

**条件反转**：以下任一需求被确认时重开评估——
- 需要 **FB2/CBZ/漫画**批量导入（C 的独占能力，foliate-js 亦有 CBZ 但 FB2 亦在其列，需再对表）；
- Apace 确认**永久私有、永不公开分发**，且接受 10MB 级首载换单一引擎的简化；
- MuPDF wasm 未来版本加入 KF8/AZW3 或多线程构建成熟（当前 npm 版没有）。

### G4. 需求收集（只有你能回答的问题）

1. **分发模型**：Apace 会不会有公开 URL / 应用商店 / 付费托管的一天？（决定 AGPL 是硬否决项还是纸面风险）
2. **真实书库**：你手头 MOBI/AZW3 存量书有几本、什么年代？经典 MOBI（BOOKMOBI/PalmDOC）还是 Kindle 时代的 AZW3/KFX？（决定 MOBI 支持的真实价值，以及 foliate-js 是否必要）
3. **格式野心**：FB2 / CBZ / 漫画归档是否在产品设想内？（C 的独占增量）
4. **移动端定位**：iOS Safari / Android WebView 是不是一等目标？（决定 3.46MB br 首载 + grows-only 堆的接受度）
5. **vendor 接受度**：foliate-js 无 semver（git-pin 消费），把它 vendor 进 `src/lib/parse/` 可接受吗？（MOBI 路线的实施形态）

---

## 附录 A · 本地实证（2026-09-29，M1 Mac / node 22.22 / mupdf@1.28.1 tarball）

- **基准**（同文件同机：200 页 CJK / 3.1MB / 146,330 字符，fitz 生成嵌入 Songti 子集）：
  mupdf-wasm 热跑 **97ms**（5 轮字节级一致）vs Apace pdf.js 管线热跑 **294-306ms** → **≈3×**。
  修正此前跨书实验暗示的 6-15×。字符数差 2（146330 vs 146328，边界空格口径）。
- **内存**（node --expose-gc，每轮 = 整本解析）：有 `st.destroy()/page.destroy()/doc.destroy()`
  纪律 → RSS 120.3→120.7→120.7MB **零泄漏**；无 destroy → 131.0→148.8→166.6MB **每本 +17MB，
  GC 后不回收**（FinalizationRegistry 实战不兜底，与 #161 官方机理一致）。
- **工件事实**：wasm 10,409,826B / .br 3,632,923B；胶水零 SharedArrayBuffer/crossOriginIsolated
  引用（单线程）；sbrk 式堆上限 2GB；`locateFile`/`wasmBinary` 双加载；`memento` 泄漏审计
  release 构建不可用；`emptyStore()/shrinkStore(pct)` 导出。
- **格式 strings**：`mobi_open_document`/`mobi_recognize_content`/"premature end in mobi
  palmdoc data"/`application/x-mobipocket-ebook` 在；**KF8/AZW/kindle 零命中**。
- **EPUB 实测**：打开/元数据/nav TOC/stext 全通，但警告 `unknown epub version: 3.0`。

### G5. 需求收集结果与终局裁决（2026-09-29，Tywin 答复）

| 问题 | 答复 | 对裁决的影响 |
|---|---|---|
| 分发模型 | **会公开分发** | AGPL 从"悬顶"变**硬否决**（§13 源码披露义务触发，唯一豁免是 Artifex 商业授权） |
| MOBI/Kindle 存量 | **零或极少** | C 的核心动机消失——为一个自己没有的格式付 10MB + AGPL + 重写成本 |
| 移动端定位 | **一等目标** | 3.46MB(br) 额外首载 + grows-only 2GB 堆在 iOS Safari 的风险被放大 |
| foliate-js vendor | 暂不决定 | 因 MOBI 存量≈0 而暂不需要决策 |

**终局裁决：否决方案 C，无条件重开项全部关闭。** G3 的三个条件反转项逐一核销：
公开分发已确认（AGPL 硬否决生效）、MOBI 存量≈0（价值主张不复存在）、FB2/CBZ 无需求表达。
维持现役架构：pdf.js（PDF）+ 自写 epub.ts（EPUB）+ txt 路线，全部 Apache-2.0/MIT 友好。
未来若 MOBI 需求真实出现，首选 foliate-js mobi.js（MIT）vendor 路线，届时单独评估。
