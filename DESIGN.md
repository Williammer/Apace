---
name: Apace
description: A science-based speed-reading trainer and immersive enjoyable reader — built for reading in the AI era.
colors:
  # Canonical family: study (default), light mode. Six families x light/dark ship in index.css [data-thm][data-mode] blocks.
  paper: '#f4f2ea' # Warm Ivory Paper — page ground, ~90-95% of any screen
  paper-2: '#f8f7f0' # Raised Paper — card surfaces, one tonal step above paper
  ink: '#23201a' # Soft Ink — body text, never pure black
  muted: '#6b675c' # Muted Ink — secondary text, meta lines
  hair: '#d8d4c8' # Hairline — 1px separators, the structural language
  hair-2: '#c6c1b2' # Hairline Strong — control borders, card outlines
  hue: '#1d5c50' # Jade Instrument Accent — lines, marks, the stage's key character
  hue-band: '#dbe7e1' # Accent Band — selected tabs, done-paragraph tint, quiet fills
  hue-deep: '#123f36' # Accent Deep — emphasized text, active states
  btn-bg: '#1d5c50' # Button Face — the one solid block per screen
  btn-ink: '#f4f2ea' # Button Ink
  err: '#a04040' # Error Red — destructive actions only
  # Dark counterparts (study dark): light/dark is a first-class dimension, never pure #000/#fff.
  paper-d: '#191613'
  paper-2-d: '#1f1b17'
  ink-d: '#f7f1e3' # tinted near-white, 16.0:1
  muted-d: '#ada38b' # 7.2:1
  hair-d: '#5c524a' # 2.4:1 — calibrated visible, not glowing
  hair-2-d: '#665c50' # 2.8:1
  hue-d: '#c8502e'
  hue-band-d: '#2e231d'
  hue-deep-d: '#e2855c'
typography:
  display:
    fontFamily: '"TsangerJinKai 05", "Kaiti SC", "STKaiti", serif'
    fontSize: '21px'
    fontWeight: 600
    letterSpacing: '-0.01em'
  headline:
    fontFamily: '"TsangerJinKai 05", "Kaiti SC", serif'
    fontSize: '19px'
    fontWeight: 600
  body:
    fontFamily: '"TsangerJinKai 05", "Kaiti SC", -apple-system, sans-serif'
    fontSize: '15px'
    lineHeight: 1.75
  reading-body:
    fontFamily: '"TsangerJinKai 05", "Kaiti SC", serif'
    fontSize: '17px'
    lineHeight: 2.1
  reading-latin:
    # User-selectable Latin-script reading option (html[data-font='inter']); webfont
    # via @fontsource-variable/inter — the sans CJK tail carries Chinese fallback
    fontFamily: '"Inter Variable", "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei"'
    fontSize: '17px'
    lineHeight: 2.1
  label:
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
    fontSize: '11px'
    letterSpacing: '0.12em'
rounded:
  bar: '2px' # stage marks, blackout bands
  control: '3px' # buttons, tabs, inputs
  panel: '4px' # cards, popovers
  sheet: '8px' # bottom sheets
  pill: '99px' # chips, chip-class tags, capsule bars
spacing:
  xs: '4px'
  sm: '8px'
  md: '12px'
  lg: '16px'
  xl: '24px'
components:
  button-primary:
    backgroundColor: '{colors.btn-bg}'
    textColor: '{colors.btn-ink}'
    rounded: '{rounded.control}'
    padding: '15px'
    height: 'full-row'
  button-primary-sm:
    backgroundColor: '{colors.btn-bg}'
    textColor: '{colors.btn-ink}'
    rounded: '{rounded.control}'
    padding: '11px 16px'
    fontSize: '13.5px'
  nav-tab:
    backgroundColor: '{colors.paper}'
    borderColor: '{colors.hair-2}'
    rounded: '{rounded.control}'
    padding: '6px 14px'
  nav-tab-active:
    backgroundColor: '{colors.hue-band}'
    textColor: '{colors.hue-deep}'
  chip:
    backgroundColor: 'transparent'
    textColor: '{colors.muted}'
    rounded: '{rounded.pill}'
    padding: '5px 13px'
  chip-active:
    backgroundColor: '{colors.hue-band}'
    textColor: '{colors.hue-deep}'
  card:
    backgroundColor: '{colors.paper-2}'
    rounded: '{rounded.panel}'
    padding: '24px'
  input-value:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.hue-deep}'
    rounded: '{rounded.control}'
    padding: '6px 4px'
---

# Design System: Apace

## Overview

### Development-only design study

Run `npm run prototype` to compare three throwaway layouts on the existing home
route: `/?variant=A` (轻盈纸页, EasyRead-inspired reader-first layout),
`/?variant=B` (专注仪表, training workbench), and `/?variant=C` (阅读藏室,
library-first layout). The floating switcher supports buttons and left/right
keys; editing fields and dialogs retain their own arrow-key behavior.

This is a deliberate experiment outside the production doctrine below:
8–12px floating surfaces, two-layer elevation, subtle hover lift and 140/240ms
state transitions are allowed **only** under `html[data-prototype]`.
Prototype palettes and motion/elevation tokens live in `src/index.css`;
composition and scoped component overrides live in the DS's `components.css`.
All three directions include light/dark previews, responsive layouts,
keyboard focus and reduced-motion support.

Real books and session counts are read-only; layout settings, notes, bookmarks
and the illustrative training loop stay in memory. Empty libraries show
explicitly labeled original demo text. No prototype training session is recorded.
The component laboratory exposes existing DS buttons, inputs, sliders,
validation, popovers, tooltips and dialogs. Production builds disable the variant
route rendering and switcher. These are proposals, not a selected production
design: after a direction is chosen, archive the full experiment on a throwaway
branch and properly integrate only the agreed design into the real components.

**Creative North Star: "The Instrument & The Study"**

Apace runs on one token chassis — warm paper, soft ink, hairlines, a single instrument accent — expressed in two registers. The **Instrument** register (training desk, training stage, measurement tables) behaves like a trusted measuring device: a status readout bar, a full-width hairline progress rule, tabular numerals that cross-verify (absolute count + percentage + bar fill), and a done-band that materializes "how much has been read". The **Study** register (reading room, library) is a private paper-and-ink reading space: generous line-height (2.1), indented paragraphs, ghost controls that recede behind the text, quantitative information demoted to small gray type. Training surfaces obey instrument discipline; reading surfaces obey study warmth; both share the same slots, type system, and rail.

Color is scarce by doctrine: paper covers ~90-95% of any screen, ink ~5%, the accent under 5% and only where meaning lives — current state, brand mark, or the one primary action. Dark mode is never pure black on pure white: every family's dark paper carries hue, ink is a tinted near-white (~16:1), and hairlines are calibrated to be visible without glowing (2.3-2.9:1). Depth comes from tonal steps and 1px hairlines, not shadows; shadows exist only on floating layers. Typography is CJK-first: the Kaiti serif (with Songti/Fangsong/Heiti alternates) carries identity; a monospace stack with tabular numerals carries every number. Punctuation is layout — `·`, 《》, `——`, `›` do the separating work that icons would do elsewhere.

**Key Characteristics:**

- One chassis, two registers: instrument (precise, restrained, trusted) and study (quiet, warm, private)
- Hairline skeleton: 1px lines structure everything; shadows only for floating layers
- Scarce accent: <5% of any screen, one solid block maximum, tied to state or action
- Tinted dark mode: no pure #000/#fff anywhere; six families x light/dark
- CJK-first typography: serif personality + tabular mono numerals; punctuation as separators
- The left rail (讀 mark, dot axis, SRL footnote) is the site-wide signature composition

## Colors

The palette is a paper-and-ink system: one warm paper ground, one soft ink, one instrument accent, and hairlines — replicated across six families (Warm Paper / Scholar's Study / Brass Observatory / Laboratory / Proofing Room / Daylight Windowsill), each in light and dark.

### Primary

- **Jade Instrument Accent** (`{colors.hue}`): the stage's ORP key character, the progress bar fill, focus marks. Appears where measurement happens.
- **Accent Deep** (`{colors.hue-deep}`): emphasized text, active tab text, stepper values. The accent's readable voice.

### Secondary

- **Accent Band** (`{colors.hue-band}`): quiet fills — selected tabs, the done-paragraph tint, selected chips. Color as state, not decoration.

### Neutral

- **Warm Ivory Paper** (`{colors.paper}`): page ground, the dominant surface (~90-95%).
- **Raised Paper** (`{colors.paper-2}`): cards and lifted surfaces, one tonal step up.
- **Soft Ink** (`{colors.ink}`): all body and heading text; never pure black.
- **Muted Ink** (`{colors.muted}`): meta lines, hints, secondary controls.
- **Hairline** / **Hairline Strong** (`{colors.hair}` / `{{colors.hair-2}}`): the 1px structural vocabulary.
- **Error Red** (`{colors.err}`): destructive actions only (delete button text + icon); never decorative.

### Named Rules

**The Quiet Accent Rule.** The accent family occupies under 5% of any screen and marks exactly three things: current state, the brand mark, or the primary action. One solid accent block per screen, maximum.

**The Tinted Paper Rule.** Dark mode never uses pure #000 backgrounds or pure #fff text. Every dark token carries its family's hue; ink sits at 15-18:1 contrast (tinted near-white, per mainstream reading platforms), hairlines at 2.3-2.9:1. In light mode the same holds inverted: warm cream, not white; soft ink, not black.

**The Two Registers Rule.** Training surfaces (stage, readouts, tables) run instrument discipline — cool heads, warm points, numbers first. Reading surfaces (reading room, library) run study discipline — warm paper dominates, controls recede, no numbers larger than the text they describe.

## Typography

**Display/Body Serif:** TsangerJinKai 05 (Kaiti SC / STKaiti / KaiTi fallbacks) — the identity face for brand, headings, and reading body. Site-switchable to Songti, Fangsong, or Heiti stacks.
**Latin Reading Option:** Inter Variable (Fontsource webfont, fifth body-font slot) for Latin-script books — the sans CJK tail keeps Chinese UI/text on PingFang, never the browser default.
**UI Body:** the same CJK stack flowing into system sans — one family feeling, no sans/serif split personality.
**Label/Mono:** ui-monospace / SF Mono / Menlo with the CJK font tailed onto the stack (monospace has no CJK glyphs; the tail prevents fallback leaks).

**Character:** a literate, print-era voice — the serif carries personality while the mono carries precision; punctuation (·, 《》, ——, ›) does the separating that icons would do elsewhere.

### Hierarchy

- **Display** (600, 21px, -0.01em): the brand wordmark and page lead headings.
- **Headline** (600, 19px): card headings, result figures.
- **Title** (600, 15px serif): section headings (今日处方 / 近六次测定).
- **Body** (400, 15px/1.75): UI prose, hints, buttons.
- **Reading Body** (400, 17px/2.1, max 42em column): the reading room's serif text; line-height is the product.
- **Latin Reading** (400, 17px/2.1): the same reading rhythm in Inter Variable for English books — a font option, not a second personality.
- **Label** (400, 11-12.5px mono, +0.12em, tabular-nums): every number, readout, and meta line.

### Named Rules

**The Honest Axis Rule.** Every measurement renders in tabular numerals, cross-verifiable in place (absolute count + percentage + bar fill agree). No vanity rounding, no decorative chart shapes over honest axes and reference bands.

## Layout

A single narrow column, centered: content width `min(560px, 94vw)` (reading column `min(720px, 94vw)`, stage text capped at 42em). Structure is vertical: top bar → cards/sections → footnote link; sections separate by full-width hairlines and generous whitespace, never by color blocks. The **left rail** (讀 mark, six-dot axis, SRL footnote) appears at ≥880px and yields 56px of left margin; the reading room adds its TOC column at ≥1200px. Desktop (≥1024px) renders at a 150% zoom equivalent (browser cmd+ semantics, `zoom: var(--z)` with `--z: 1.5`, viewport-unit rules divided by the `--z` compensator); mobile keeps 100% with a one-row top bar at ≤640px. The training stage is a fullscreen fixed overlay: status readout bar → hairline progress rule → centered stage with invisible 20% edge-flip zones. Spacing rhythm: 4/8/12/16/24px; card padding 24px; the app breathes through bottom whitespace, not packed grids.

## Elevation & Depth

Flat by doctrine. Surfaces separate by tonal steps (paper vs raised paper) and 1px hairlines; the accent band is the only recurring fill. Shadows exist solely on floating layers — popovers and sheets:

- **Popover shadow** (`box-shadow: 0 10px 28px color-mix(in srgb, var(--ink) 14%, transparent)`): the Aa layout popover and pause-time config panel.
- **Overlay dim**: bottom sheets sit on a scrim, not a shadow.

### Named Rules

**The Hairline Rule.** If two surfaces need separating, the answer is a 1px hairline or a tonal step — never a shadow, never a colored block. A shadow means "this floats above the page" and nothing else.

## Shapes

Small-radius form language: controls 3px, panels 4px, stage marks 2px, bottom sheets 8px; the 99px pill is chip-class geometry — filter chips and small tags (theme-mode dots, keyword pills) — and doubles as the capsule radius of measurement bars (zone bar, progress dots). Borders are 1px and low-contrast; the dashed border is a negative/distinguishing mark — the import drop-zone (the one "container waiting to be filled"), the dark-series trend line and moon tag, and the wrong-answer option — never a positive or resting state. Two signature geometries: the **ORP mark** (single-stroke round-cap "A" whose crossbar stops at the reading axis, x=32) and the **floating side bar** — a 3px accent rule suspended in negative space at the current paragraph's left edge, taking no layout, spanning merged step groups. Type-level geometry: the done-band hugs text with no padding, pixel-identical to the real line-height it replaces.

## Components

Restrained instrument controls throughout: hairline borders, small radii, quiet hovers (a band fill or a border shift, never motion), the accent spent only on state.

**Source of truth.** UI components live in the `@apace/ds` pnpm workspace package (`design-system/src/components/*`), styled by `design-system/src/components.css`; the app imports from `@apace/ds` and loads that css once in `src/main.tsx` — the app has no `src/components` of its own. Tokens and the six theme families stay in the app's `src/index.css` (mirrored to `design-system/src/tokens.css` for Storybook; the two are kept in sync); the app stylesheet retains page composition (`.vc-root`, `.vc-card`, book rows), the training stage (`.stg`), and the reading room. Interaction behavior comes from `@base-ui/react` (headless primitives) — every visible property is DS css on the token chassis; no library look leaks through.

### Buttons

- **Shape:** 3px radius.
- **Primary:** button face (`{colors.btn-bg}`) + button ink, full-row, 15px padding, 16px semibold text — the screen's one solid block.
- **Primary-sm:** the same solid block at inline size — 13.5px text, 11px/16px padding, no-wrap — for quiz and panel actions.
- **Secondary/Ghost:** 1px hairline-strong border, muted ink text; hover shifts to accent-deep text + accent border. Text-only ghost buttons (library row actions) pair a 13px feather-stroke inline SVG (zap / open book / pencil / trash) with the label; delete renders in Error Red.
- **The `Button` component** exposes four variants in one visual language: `primary` / `primary-sm` / `quiet` (hairline outline, muted — the top-bar acts) / `tab` (quiet plus band fill when active, `aria-current` for the current page).
- **Focus:** 2px accent outline, 2px offset; inputs additionally gain a 3px accent-band ring.

### Chips

- Filter chips: 99px pill, 1px hairline-strong border, transparent ground, muted ink; active = accent band fill + accent-deep text + accent-deep border. Chip-class tags (theme-mode dots, reader keyword pills) share the geometry; the pill is never given to a primary control.

### Cards / Containers

- 4px radius, raised-paper ground, 1px hairline-strong border, 24px padding, `min(500px, 94vw)` width. No shadow at rest.

### Inputs / Fields

- Stepper value fields: paper ground, 1px hairline-strong border, 3px radius, centered mono tabular value in accent-deep; focus ring 3px accent band. ± buttons are 32px squares (44px on coarse pointers) with an 0.08s press scale.
- Select: stepper-family trigger — paper ground, 1px hairline-strong border, 3px radius, 13px accent-deep value with a hairline chevron; options are plain strings or `{ value, label }` pairs when the stored value and the human text differ; the popup rides the popover shadow as a `ds-panel` menu.

### Navigation

- Top-bar tabs: 13px semibold text buttons on paper ground with a 1px hairline-strong border; the current tab gets accent-band fill + accent-deep text + accent-deep border. No underlines, no icons. Mobile (≤640px): brand + theme buttons share row one, tabs fill row two — then all on one row at ≥640px with compact metrics.

### SessionStats (measurement table)

The 近六次测定 section: a 12px hairline table (date · light/dark mark · mode · wpm · zone bar · comprehension · duration · verdict) plus an SVG trend chart with switchable dimensions (速度 / 理解率 / 用时) and a comfort-band rect. The two theme-mode series are distinguished by marks, not a second hue: light = solid line + filled dots, dark = dashed line + hollow dots — The Quiet Accent Rule applied to data display.

### UndoToast

Delete feedback surface: accent-band fill, hue-deep 13px text, a bold borderless 撤销 action. The 6-second undo window and stack are owned by the routes; the DS ships the surface only.

### The Training Stage (signature)

A fullscreen instrument: readout bar (material · state · action hint · `X / Y units · P%` in tabular mono) → 3px full-width progress rule → centered stage. RSVP pins the ORP character on the vertical axis with hairline ticks above/below; blackout renders a resident page of paragraph groups — done groups become accent-band blocks (text transparent, line-height pixel-identical), the current group gets the floating side bar, single-line paragraphs merge into the next step without gluing their text. Everything renders via direct DOM writes; the 50-200ms cadence is the product and no visual may burden it.

### The Left Rail (signature)

At ≥880px: the 讀 mark (click = home), a six-dot position axis, and the SRL footnote on a hairline vertical — the book-spine/ruler composition that ties every page together. Decorative, aria-hidden.

## Do's and Don'ts

### Do:

- **Do** keep accent coverage under 5% per screen, one solid accent block maximum (The Quiet Accent Rule).
- **Do** render every number in the mono tabular stack; let counts, percentages, and bar fills agree.
- **Do** separate surfaces with 1px hairlines and tonal steps; reserve shadows for floating layers.
- **Do** carry hue into every dark token; target ink 15-18:1, hairlines 2.3-2.9:1 (The Tinted Paper Rule).
- **Do** keep the stage's render path free of any visual that burdens the 50-200ms cadence.
- **Do** use punctuation (·, 《》, ——, ›) as separators before reaching for icons.
- **Do** add UI components to `@apace/ds`, not the app; reuse its css families before writing new css anywhere.

### Don't:

- **Don't** introduce a second accent hue, gradients, or decorative color blocks.
- **Don't** use pure #000 or #fff in dark mode, or pure black/white in light mode.
- **Don't** add gamification visual language (badges, streaks, celebration confetti) — calm is the product stance.
- **Don't** give pill radii to primary controls, or large radii (>8px) to anything — the pill is chip-class and capsule-bar geometry only.
- **Don't** replace the serif identity face with a neutral system sans for body or headings.
- **Don't** put icons where a number, a hairline, or punctuation can do the job.
