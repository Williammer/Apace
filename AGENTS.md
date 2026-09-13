# Apace — working rules

Science-based speed-reading trainer and reader. Vite + React 19 + TanStack
Router + Dexie, local-first.

## Commands

- `npm run dev` — dev server. `npm run verify` — lint + format check + tests +
  build; run before claiming done. `npm run mutation` — Stryker mutation score.

## Styling

- Styling is centralized: semantic classes + design tokens live in
  `src/index.css` (6 theme families x light/dark as `html[data-thm][data-mode]`
  custom properties). Reuse a class/token before writing new CSS; never
  hardcode a hex that exists as a token (`--paper/--ink/--hue/--hair…`).
  Doctrine and Do/Don't list: `DESIGN.md` (+ `.impeccable/design.json`).
- Zero UI/styling dependencies is a standing decision (no tailwind, no
  component lib). A new UI dep needs an explicit ask, not an agent's convenience.
- Fonts: the mono stack must keep the CJK tail (see index.css); body font
  switches via `html[data-font]`, not new @font-face.
