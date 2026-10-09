# <picture><source media="(prefers-color-scheme: dark)" srcset="assets/brand/apace-mark-dark.svg"><img src="assets/brand/apace-mark-light.svg" height="32" alt="Apace mark"></picture>pace

**A science-based speed-reading trainer and immersive enjoyable reader — built for reading in the AI era.**

**中文名：Apace 十行** —— 「一目十行」的「一目」换成 Apace：用 Apace，一目十行。把成语练成本领。

A local-first speed-reading trainer for your own books. Import PDF / EPUB / TXT, drill with three evidence-inspired training modes, read daily with timed sessions, and measure what you actually retain — all in your browser, nothing uploaded.

Built for Chinese and English text on equal footing: reading speed is counted in characters per minute (字/分) for CJK books and words per minute for Latin ones.

## Features

### Three training modes

| Mode                                | What it does                                                                                                                                                                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RSVP word flash** (逐词快闪)      | Words flash at a fixed point. The ORP (optimal recognition point) key character is pinned to the stage axis so your gaze never wanders. Configurable WPM and chunk size.                                                                                                                                              |
| **Line-group flash** (行组闪视)     | Several full lines flip as a group — a multi-line reading drill. Lines are packed _within_ a paragraph and never glued across paragraph boundaries. Optional vertical offset (±px, 6px steps) if you prefer reading above center.                                                                                     |
| **Progressive blackout** (整段涂黑) | A full page of paragraphs stays resident; read paragraphs become a tinted band, the current one is marked by a floating side bar. Pages always fit the viewport — no scrollbar (adaptive line-height/size squeeze). Single-line paragraphs share a step with the next paragraph, with original line breaks preserved. |

Every mode supports **live reconfiguration while paused** (interval, sizes, offsets) — position is anchored in unit space, so nothing jumps or re-reads.

### Daily reading (伴读)

A distraction-free serif reading view with a three-state timer (start / pause / resume — paused time is excluded from the tally), scroll-position progress, chapter TOC, layout settings (line-height / font size / page width), and a one-tap jump from any paragraph straight into flash training on that paragraph.

### Comprehension, not just speed

- **Post-session recall rating** (1–5 stars) and a **cloze quiz** generated locally from the book text — the answer key is the original text itself, so scoring is objective with zero network calls.
- Sessions record speed, duration, units, comprehension score, and even the light/dark theme you trained in.

### Your library, your labels

- Import PDF / EPUB / TXT; parsing (pdf.js, hand-rolled OPF/spine EPUB reader) happens entirely in the browser.
- TOC anchors are detected per format (EPUB nav / PDF outline / TXT heading patterns) and mapped to paragraph indexes.
- Reading states transition automatically: any progress → _reading_, finished → _read_; custom labels are never touched. Recently read books sort to the top.
- Deletions execute immediately with a 6-second undo window.

### Six theme families × light/dark

Five atmospheric families from the v3 prototype round (Scholar's Study, Brass Observatory, Laboratory, Proofing Room, Daylight Windowsill) plus **Warm** — a science-based eye-comfort family listed first:

- **Light**: positive polarity on warm cream paper (bright backgrounds constrict the pupil → sharper focus, per Buchner & Baumgartner's polarity research), soft ink at ~11:1 contrast instead of the harsh 21:1 black-on-white.
- **Dark**: #17-grade warm gray (never pure black) with warm-white text at ~12:1 (halation-safe) and a desaturated amber accent (Material dark-theme guidance).

Dark-mode ink across all families sits in the mainstream reading-app band (~15–18:1, tinted whites), and hairlines/muted text are WCAG-calibrated so dividers are actually visible.

Four CJK body fonts (Kaiti webfont, Songti, Fangsong, Heiti) selectable site-wide.

### Platform behavior

- Desktop renders at a 150% zoom equivalent (browser cmd+ semantics), mobile stays 100%.
- Keyboard: `Space` pause/resume, `←`/`→` skip, `Esc` exit-with-save. Auto-pause when the tab hides.
- Accessibility: visible focus rings, real buttons, ARIA roles/labels, screen-reader status lines.

## Tech stack

Vite · React 19 · TanStack Router · Dexie (IndexedDB) · pdf.js · JSZip · TypeScript · Vitest

**Local-first by design**: books, sessions, and progress live in your browser's IndexedDB. The schema is sync-ready from day one (uuid v7 keys, `updated_at`, tombstone fields) for a staged backend (Workers proxy → sync → more) — none of which exists yet, by decision: the biggest uncertainty is the training UX, not the infra.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command           | Purpose                                                                          |
| ----------------- | -------------------------------------------------------------------------------- |
| `npm run dev`     | Vite dev server                                                                  |
| `npm run build`   | Type-check + production build                                                    |
| `npm test`        | Vitest (25 unit tests: unit tokenization, step building, timing, offset mapping) |
| `npm run preview` | Preview the production build                                                     |

## Architecture notes

### Design-system prototypes

`npm run prototype` opens the existing home route with three development-only
directions. Switch with the floating bottom bar or the left/right arrow keys:
The visual reference is [EasyRead's demo](https://edwardxlai.github.io/easyread/demo/);
no reference-site code or article content is copied.

| URL           | Direction | Composition                                                                                            |
| ------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `/?variant=A` | 轻阅      | EasyRead-inspired lightweight toolbar, inset segmented controls, left navigation, quiet reading column |
| `/?variant=B` | 书页      | Open-book spread, title/contents on the verso, reading on the recto, layered paper edges               |
| `/?variant=C` | 视野      | Focus-first instrument workspace, inset reading/training stage, right control rail                     |

All three include reading, rhythm-training preview, searchable library, typography
popover, temporary notes, light/dark preview, focus/hover/pressed states, and
reduced-motion support. Existing books and session records are read-only; an empty
library uses original in-memory sample text. The reading preview is text-only
(not the production EPUB/PDF rich renderer). Preferences, notes and training
interactions never write to storage. The state disclosure above the switcher shows
the active settings. Removing `variant` or choosing **退出** restores the normal app
and its theme/font; production builds do not mount the prototype.

Source: `src/routes/DesignSystem*.prototype.tsx`, shared
`PrototypeSwitcher`, and the explicitly marked prototype block in `src/index.css`.
The exploration lives on `prototype/design-system-three-directions`; no direction
has been selected for production yet. Keep the full comparison on that branch,
then implement the chosen direction separately rather than shipping the prototype.
Following the throwaway-prototype convention, its render helpers have targeted
complexity exemptions and no new test scaffolding. These exemptions do not apply
to production code and must not be carried into the selected implementation.

Three engineering "red lines" govern the codebase:

1. **The training stage renders imperatively.** The stage DOM is written directly per tick via refs, bypassing React state — timer-accurate rendering can't afford reconciliation. Sparse events (pause/resume) are the only things that go through React.
2. **Progress is stored as a unit offset**, not a step index. Step boundaries change with configuration (chunk size, line width, merged paragraphs); the unit offset is the cross-config invariant that makes resume-after-reconfigure exact.
3. **Dual-script units are first-class.** Latin word = 1 unit, CJK char = 1 unit, punctuation = 0 — full-width punctuation is an independent zero-unit token that never swallows the following character.

```
src/
├── db/schema.ts      # Dexie schema + record helpers (sync-ready fields, label auto-transitions)
├── lib/              # Pure logic: units/tokenization, session state machine, quiz generation,
│                     #   theme & font registries, import pipeline, analysis/coach
├── stage/render.ts   # Imperative stage rendering (RSVP / flash / blackout + page fitting)
├── routes/           # Home, Train, Reader, Library, Manage (TanStack Router)
└── components/       # TopBar, Stats, Quiz, Rail
```

## Roadmap

- PWA shell → Capacitor (local notifications for training reminders)
- Staged backend: Cloudflare Workers proxy (BYOK + rate limiting) → sync → agent-native capabilities
- AI-generated comprehension questions (the current cloze generator is deliberately offline and objective)

## License

Proprietary — all rights reserved. This repository is private. If the client is ever open-sourced, the plan is open core: permissive license (Apache-2.0) on the client, AI/backend code stays closed. Public launch requires Terms of Service and a Privacy Policy.
