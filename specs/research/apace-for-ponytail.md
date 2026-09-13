# Can ponytail adopt Apace to improve code quality?

Date: 2026-09-13
Question (from user): "请研究ponytail能否引入apace，帮助提升代码质量" (subject confirmed as **Apace** after an initial "apath" misreading — no such tool exists; the name referred to this repo's own app)

## TL;DR

**Adopt-with-conditions — but the condition is: NOT inside ponytail.** Apace
(the app's design system) is exactly what ponytail's ladder rung 2 — "Already
in this codebase? … Look before you write" — means for UI work, and rung 5
already forbids the new styling dependency. Modifying ponytail to say so buys
nothing: the plugin cache is overwritten on update, a fork is heavy
maintenance for one line, and a composing skill duplicates what four lines of
repo instructions do. The durable, lazy integration is a short **`Apace/CLAUDE.md`**
(verbatim draft below) that feeds ponytail's existing rung 2 with the repo
map: tokens and semantic classes live in `src/index.css`, doctrine in
`DESIGN.md`, zero UI deps is the standing rule. Ponytail stays generic; the
repo supplies the specifics.

## What Apace is (primary source: local disk)

Apace is the app itself — this repo's speed-reading trainer
(`Apace/package.json`: name "apace", Vite + React 19 + TanStack Router +
Dexie; the old `app/`/`app2/` layout is gone, the project was consolidated
into `Apace/`). Its design system is a documented, implemented token chassis:

| Piece | Path | What it holds |
|---|---|---|
| Design spec | `Apace/DESIGN.md` | Frontmatter token block (colors incl. dark counterparts, typography stacks, radii 2/3/4/8/99px, spacing 4-24px, component recipes) + doctrine: "The Instrument & The Study", Quiet Accent (<5% per screen), Tinted Paper (no pure #000/#fff), Hairline Rule, Honest Axis (tabular numerals), Two Registers; explicit Do's/Don'ts (no second accent, no gamification visuals, no icons where punctuation works) |
| Machine sidecar | `Apace/.impeccable/design.json` | schemaVersion 2; color metadata with tonal ramps, typography purposes, 5 motion presets, 4 breakpoints (640/880/1024/1200px), 7 component recipes with ready HTML+CSS, full narrative/rules mirror — generated 2026-09-13 from live observation |
| Implementation | `Apace/src/index.css` (521 lines) | Tokens as CSS custom properties in `html[data-thm][data-mode]` blocks — **6 families** (study/obs/lab/room/lamp/warm) × light/dark (memory said 5; the code says 6 — `warm` was added later per the comment in `src/lib/theme.ts`), 4 body-font stacks via `html[data-font]`, CJK-tailed mono stack, desktop `zoom` compensator `--z` |
| Theme logic | `Apace/src/lib/theme.ts` | `ThemeFam` union, `FAMS` display list, localStorage persistence (`sr:theme`) |
| Data | `Apace/src/db/schema.ts` | Sessions record `theme_fam` + `theme_mode` (light/dark is a first-class dimension) |
| Styling pattern | `Apace/src/components/*.tsx`, `Apace/src/routes/*.tsx` | Components are semantic-`className` based; virtually all styling lives centrally in index.css — `package.json` has **zero UI/styling dependencies** (no tailwind, no component lib) |

Known drift already in the tree (the kind of thing a rule prevents):
`Apace/src/components/TopBar.tsx:8-13` hardcodes 12 hex values that duplicate
index.css tokens (a per-family badge map) instead of reading the tokens.

## What ponytail is (primary source: local disk)

Plugin `@dietrichgebert/ponytail` v4.8.3 (MIT, https://github.com/DietrichGebert/ponytail),
installed from its own marketplace:

- Running copy: `~/.claude/plugins/cache/ponytail/ponytail/4.8.3/`
  (marketplace clone: `~/.claude/plugins/marketplaces/ponytail/`)
- Core: `skills/ponytail/SKILL.md` — the ladder: (1) does this need to exist
  (YAGNI), (2) **already in this codebase → reuse it, "look before you write;
  re-implementing what's a few files over is the most common slop"**, (3)
  stdlib, (4) native platform feature, (5) **already-installed dependency —
  "Never add a new one for what a few lines can do"**, (6) one line, (7)
  minimum that works. Plus `ponytail:` comment markers, the one-runnable-check
  rule, levels lite/full/ultra.
- Siblings: `skills/ponytail-review/SKILL.md` and `skills/ponytail-audit/SKILL.md`
  (complexity-only review, tags `delete:/stdlib:/native:/yagni:/shrink:`;
  correctness/design explicitly out of scope), `ponytail-debt` (harvests
  `ponytail:` comments), `ponytail-gain`, `ponytail-help`.
- Injection mechanism: `hooks/ponytail-instructions.js` reads the SKILL.md,
  filters by active mode, injects the "PONYTAIL MODE ACTIVE" block per session.
- **Constraint that decides this question:** the cache dir is regenerated on
  plugin update (registered in `~/.claude/plugins/installed_plugins.json`);
  edits to SKILL.md or hooks there are throwaway.

## Fit analysis

**1. The desired behavior is already entailed by the ladder.** "When writing
UI here, use Apace tokens/classes before hand-rolled CSS or new UI deps" is
not a new rule — it IS rung 2 (the classes and tokens already live here) plus
rung 5 (never add a dependency for what a few lines can do). A generic ponytail
already produces this behavior in any session that knows the repo layout. The
only real gap is knowledge: ponytail says "look before you write" but cannot
say *where to look in a repo it has never seen*.

**2. Design consistency already has a governor — and it isn't ponytail.** The
installed `.impeccable` skill owns frontend design work and consumes exactly
`DESIGN.md` + `.impeccable/design.json` (the sidecar exists because of it).
Ponytail-review explicitly scopes itself to complexity and routes everything
else away. Putting design doctrine into ponytail would blur that separation
and duplicate the impeccable skill's job.

**3. Every in-ponytail integration shape fails on cost:**
- *Patch the plugin cache* (`skills/ponytail/SKILL.md` or a hook): dies on the
  next `ponytail` update. Non-starter.
- *Fork DietrichGebert/ponytail*: maintaining a fork of an actively developed
  upstream (benchmarked releases) to carry one repo-specific line. Maximum
  cost, zero marginal behavior — ponytail would flag its own fork as `yagni:`.
- *User-level composing skill* ("ponytail + Apace rung"): a second always-on
  instruction file to maintain, applied user-wide across every repo where the
  Apace tokens are meaningless, duplicating a fact that belongs to this
  directory. A project-local skill (`Apace/.claude/skills/…`) fixes the scope
  but is still a file + frontmatter + trigger description for what four lines
  of CLAUDE.md state unconditionally — config for a value that never changes.

**4. Is it ponytail's job at all? Partly, and that part is covered.** Ponytail
governs laziness, not aesthetics — but "reuse the class that exists instead of
writing new CSS" *is* laziness, and it is already rung 2 verbatim. What the
user experiences as "ponytail ignoring Apace" is actually "no repo map": the
agent doesn't know index.css is the single styling surface. (Evidence it's
needed even with the current setup: `TopBar.tsx` token duplication above; and
agent pressure to add tailwind/shadcn is constant — the zero-UI-dep state of
package.json is an achievement a written rule protects.)

**5. Would it measurably improve quality?** Yes, via the repo-instruction
route: it points rung 2 at the right files, makes the zero-UI-dep rule
explicit, and gives ponytail-review a concrete `stdlib:`-analogue ("this
hardcoded hex is `var(--hue)`"). Modifying ponytail improves nothing measurable
— same behavior, added fragility.

## Recommendation

**Don't touch ponytail. Write `Apace/CLAUDE.md`** (it does not exist today —
verified; auto-loaded every session in this repo). Draft, in full:

```markdown
# Apace — working rules

- Styling is centralized: semantic classes + design tokens live in
  `src/index.css` (6 theme families x light/dark as `html[data-thm][data-mode]`
  custom properties). Reuse a class/token before writing new CSS; never
  hardcode a hex that exists as a token (`--paper/--ink/--hue/--hair…`).
  Doctrine and Do/Don't list: `DESIGN.md` (+ `.impeccable/design.json`).
- Zero UI/styling dependencies is a standing decision (no tailwind, no
  component lib). A new UI dep needs an explicit ask, not an agent's convenience.
- Fonts: the mono stack must keep the CJK tail (see index.css); body font
  switches via `html[data-font]`, not new @font-face.
```

That is the whole integration: three bullets. Ponytail's rung 2 does the
enforcement from there, `.impeccable` owns the doctrine, and the repo owns
the map. If a rule is ever wanted in review form, the right line is one
sentence in a future project CLAUDE.md extension ("flag hardcoded hexes that
duplicate tokens"), not an edit to `ponytail-review`'s skill file.

## Sources

- Apace local: `Apace/package.json`, `Apace/DESIGN.md`, `Apace/.impeccable/design.json`, `Apace/src/index.css`, `Apace/src/lib/theme.ts`, `Apace/src/db/schema.ts`, `Apace/src/components/TopBar.tsx`, `Apace/specs/` (conventions: `research/stack-selection-report.md`, `wayfinder/`)
- Ponytail local: `~/.claude/plugins/cache/ponytail/ponytail/4.8.3/` — `package.json`, `skills/ponytail{,-review,-audit,-debt,-gain,-help}/SKILL.md`, `hooks/ponytail-instructions.js`; registration `~/.claude/plugins/installed_plugins.json`
- Ponytail upstream: https://github.com/DietrichGebert/ponytail
- Context on the name: an initial reading of the request as "apath" was checked against npm/PyPI/crates/GitHub and found nothing (npm registry 404); the user confirmed the subject is Apace, this repo's app.
