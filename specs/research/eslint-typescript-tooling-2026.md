# ESLint + TypeScript lint/format toolchain — September 2026

Researched 2026-09-13 from primary sources only (npm registry, GitHub releases/API, official docs and blogs). Target repo: Apace (Vite 8 + React 19 + TanStack Router + Dexie + Vitest 4, npm, Node v22.22.3, browser-only, **typescript@^7.0.2 = native/Go TS 7**, currently zero lint/format tooling — greenfield choice).

Note on location: the repo has no `research/` at root; its convention is `Apace/specs/research/` (holds `wayfinder/`, `stack-selection-report.md`), so this file lives there.

---

## TL;DR — the mainstream default stack today

**The establishment stack (what most new TS projects still use):**

```
ESLint 10 (flat config only)  +  typescript-eslint v8 (recommended / recommendedTypeChecked + projectService)
+ Prettier 3.9.x for formatting  +  eslint-config-prettier 10.x
+ eslint-plugin-react-hooks 7.x
```

Evidence: ESLint ~113.7M and Prettier ~93.3M weekly npm downloads vs oxlint ~15.9M and Biome ~11.0M; eslint-config-prettier alone at ~43.4M/week (the ESLint+Prettier pairing is still the dominant combo). TanStack's create-tsrouter-app ESLint toolchain ships exactly this shape (ESLint + `@tanstack/eslint-config` + Prettier).

**But the momentum story is different: the official create-vite react-ts template no longer ships ESLint at all.** It ships **oxlint + TypeScript ~6.0.2**, and its README recommends `oxlint-tsgolint` for type-aware linting in production apps. Oxlint type-aware linting is powered by **typescript-go** (the TS 7 native compiler) and covers 59 of typescript-eslint's 61 type-aware rules.

### The headline problem for THIS repo: typescript-eslint does not support TypeScript 7

This repo is on `typescript@^7.0.2` — the native Go port (GA 2026-07-08). Consequences, all from primary sources:

1. **TS 7.0 ships no JS API.** The npm package contains only platform binaries + a `tsc` wrapper; no `lib/`. Official blog: "While TypeScript 7.0 is here, it does not ship with an API. We expect TypeScript 7.1 to ship with a new (and different) API."
2. **typescript-eslint 8.70.0 peer-depends on `typescript >=4.8.4 <6.1.0`.** With `typescript@7` installed, even the *parser* fails (`ERR_PACKAGE_PATH_NOT_EXPORTED`, tseslint issue #12445). Maintainer bradzacher (2026-07-09, issue #10940): "For now - there is nothing we can do to support tsgo / TSv7… there is currently no stable JS API." JoshuaKGoldberg (2026-09-11): "I'm working on this." A prototype PR for TS 7.1 native parser support (#12803) is open. **Not available today.**
3. **`tsc --noEmit` still works fine under TS 7** — the blog states TS 7.0 "is made to be compatible with TypeScript 6.0's type-checking and command-line behavior." This repo's existing `build: tsc --noEmit && vite build` is unaffected.
4. **Microsoft's official interim recipe** (same blog) for tools needing the JS API is npm aliases:
   ```json
   {
     "devDependencies": {
       "@typescript/native": "npm:typescript@^7.0.2",
       "typescript": "npm:@typescript/typescript6@^6.0.2"
     }
   }
   ```
   `@typescript/typescript6` re-exports the TS 6.0 JS API and adds a `tsc6` binary. `npx tsc` = TS 7 (fast type-check), while typescript-eslint keeps importing TS 6's JS API via the `typescript` name.
5. **oxlint's type-aware path has no such conflict**: `oxlint-tsgolint` is built on typescript-go itself, so it works natively with the TS 7 world — no JS API needed.

So the real fork for this repo: **(a)** oxlint + oxlint-tsgolint (TS7-native, Vite-template-blessed), **(b)** ESLint + typescript-eslint via the TS6/TS7 npm-alias dance, **(c)** Biome 2.5 (no tsc dependency at all), or **(d)** drop to typescript ~6.0.2 (what create-vite itself ships) and use the establishment stack with zero aliasing.

---

## Exact version table (checked 2026-09-13 via registry.npmjs.org unless noted)

| Package | Latest | Published | Notes |
|---|---|---|---|
| eslint | 10.10.0 | 2026-09-04 | Major 10 since 2026-02-06; Node ^20.19.0 \|\| ^22.13.0 \|\| >=24 |
| @eslint/js | 10.0.1 | 2026-02-06 | Ships with the v10 line |
| typescript-eslint (also eslint-plugin / parser) | 8.70.0 | 2026-09-07 | Peer: eslint ^8.57 \|\| ^9 \|\| ^10; **typescript >=4.8.4 <6.1.0** |
| typescript | 7.0.2 | 2026-07-08 | Native/Go build; platform binaries, no JS API; `next` = 7.1.0-dev |
| typescript (last JS line) | 6.0.3 | 2026-04-16 | 6.0 = final JS compiler release ("bridge" release) |
| @typescript/typescript6 | 6.0.2 | 2026-07-06 | MS compat package: TS 6.0 JS API + `tsc6` binary |
| prettier | 3.9.6 | 2026-07-21 | Still v3; no v4 exists; active cadence (3.9.0 on 2026-06-27) |
| eslint-config-prettier | 10.1.8 | 2025-07-18 | Peer eslint >=7 — fine on ESLint 10 |
| @biomejs/biome | 2.5.13 | 2026-09-10 | Major 2 line since 2025-06-17; Node >=14.21.3 |
| oxlint | 1.82.0 | 2026-09-07 | 1.0.0 was 2025-06-10; Node ^20.19.0 \|\| >=22.12.0 |
| oxlint-tsgolint | 7.0.2001 | 2026-07-21 | Repo: oxc-project/tsgolint; "powered by typescript-go, for use with oxlint" |
| eslint-plugin-oxlint | 1.82.0 | 2026-09-07 | Hybrid setups: disables ESLint rules oxlint already covers |
| oxfmt | 0.67.0 | 2026-09-07 | Oxc formatter; pre-1.0, emerging |
| eslint-plugin-react-hooks | 7.1.1 | 2026-04-17 | Flat `configs.flat.recommended` incl. React Compiler rules |
| globals | 17.12.0 | 2026-09-01 | |
| jiti | 2.7.0 | 2026-05-05 | ESLint requires >=2.2.0 for eslint.config.ts on Node |
| dprint | 0.57.4 | 2026-09-05 | ~227K downloads/week — niche |
| @tanstack/eslint-config | 0.4.0 | 2026-02-16 | Deps: typescript-eslint ^8.55, import-x, eslint-plugin-n, @stylistic; peer eslint ^9 \|\| ^10 |
| @tanstack/eslint-plugin-router | 1.162.0 | 2026-05-15 | Route-file naming rules (file-based routing) |
| @tanstack/eslint-plugin-query | 5.102.8 | 2026-08-27 | |
| create-vite | 9.2.1 | 2026-09-10 | |
| create-tsrouter-app | 0.54.43 | 2026-09-01 | |

Weekly downloads (2026-09-13, api.npmjs.org/downloads, last-week): typescript 203.4M, eslint 113.7M, prettier 93.3M, eslint-config-prettier 43.4M, oxlint 15.9M, @biomejs/biome 11.0M, dprint 227K.

Node v22.22.3 (this repo) satisfies every tool's engine range above.

---

## Ground truth from official templates (fetched today)

### create-vite `template-react-ts` (create-vite 9.2.1)
Source: https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts

- `package.json` devDeps: `oxlint ^1.79.0`, `typescript ~6.0.2`, `vite ^8.2.2`, `@vitejs/plugin-react ^6.1.0`, `@types/react(-dom) ^19.2.x`, `@types/node ^24`. **No ESLint. No Prettier.**
- Scripts: `"lint": "oxlint"`, `"build": "tsc -b && vite build"`.
- `_oxlintrc.json`: `plugins: ["react","typescript","oxc"]`, `react/rules-of-hooks: error`, `react/only-export-components: warn`.
- README: *"If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint`"* with `"options": { "typeAware": true }` in `.oxlintrc.json`.

### TanStack create-tsrouter-app 0.54.43 (react)
Source: https://github.com/TanStack/create-tsrouter-app/tree/main/packages/create/src/frameworks/react

- Base template `project/base/package.json`: `vite ^8.0.0`, `@vitejs/plugin-react ^6.0.1`, React 19.2; no lint/format deps in base — you pick a **toolchain** (mutually exclusive "linter" choice: ESLint or Biome).
- **ESLint toolchain**: devDeps `@tanstack/eslint-config latest`, `eslint ^9.20.0`, `prettier ^3.8.1`. Scripts: `lint: eslint`, `format: prettier --write . && eslint --fix`, `check: prettier --check .`. Config: `eslint.config.js` spreading `tanstackConfig`; `prettier.config.js` with `semi: false, singleQuote: true, trailingComma: "all"`.
- **Biome toolchain**: devDeps `@biomejs/biome 2.4.5`. Scripts: `lint: biome lint`, `format: biome format`, `check: biome check`.

Takeaway: TanStack's "ESLint path" is ESLint 9 + Prettier 3 + a shared config (not ESLint 10 yet — v10 is only ~7 months old); Biome is a first-class alternative. Vite's own starter has moved to oxlint + TS 6.0.2.

---

## Tool-by-tool facts

### ESLint 10
- v10.0.0 released 2026-02-06 (release notes). Breaking: **eslintrc support removed** (flat config is the only config system), deprecated `SourceCode`/rule-context methods removed, `chalk` → `styleText`, JSX reference tracking enabled, `minimatch` 10, stricter Rule Tester assertions.
- Flat config only. `eslint.config.ts` is a supported filename, but on Node it **still requires installing `jiti` >=2.2.0** as an optional dev dependency (native TS config in Deno/Bun only). JS config files take precedence over TS ones.
- Node: ^20.19.0 || ^22.13.0 || >=24.

### typescript-eslint v8 (8.70.0)
- Still major v8. Config tiers: `recommended` → `recommendedTypeChecked` → `strictTypeChecked` (+ `stylistic*`). Official typed-linting doc pattern: `extends: [js.configs.recommended, tseslint.configs.recommended, tseslint.configs.recommendedTypeChecked]` with `parserOptions: { projectService: true }` — projectService is the standard (and best-performing) way to supply type info.
- Performance stance (official perf doc): typed linting is considered worth it; expect "lint times roughly the same as your build times" — the cost mirrors `tsc` itself, and projectService avoids the old `project:` misconfiguration tax.
- TS 6.0 support was added explicitly (PR #12124) as "a bridge to the Go-native TypeScript 7.0". TS 7: not supported (see headline). ESLint 10 is supported (peer ^8.57 || ^9 || ^10).

### TypeScript 7 / typescript-go
- Announced 2026-07-08: "TypeScript 7, a 10x faster native port of TypeScript". CLI- and type-checking-compatible with 6.0. No API in 7.0; **7.1 is expected to ship a new, different API**. `@typescript/native-preview` (the old nightly channel, 8.5M/week at peak) is superseded — nightlies now run under `typescript@next` (currently 7.1.0-dev).
- Side-by-side with TS 6.0 is an explicitly supported transition state, with `@typescript/typescript6` and npm aliases as the blessed mechanism (recipe in TL;DR).

### Prettier
- 3.9.6 (2026-07-21) is latest; the 3.x line remains actively maintained (eight releases between 2026-06 and 2026-07). **No Prettier 4 exists.** ~93M downloads/week — still the default formatter for TS projects, and still paired with ESLint via `eslint-config-prettier` (10.1.8, peer eslint >=7).

### Biome 2.x
- Current 2.5.13; major version is 2 (no v3; "Roadmap 2026" doesn't promise one). v2 "Biotype" (2025-06-17) was "first tool to ship type-aware lint rules that don't rely on the TypeScript compiler (tsc)" via a Vercel-sponsored inference engine. v2.5 (2026-06-05): 500+ rules, promoted type-aware rules, cross-language/cross-file rules (module graph), watch mode, linter presets, `biome upgrade`.
- Roadmap 2026 priorities: embedded languages (CSS-in-JS/GraphQL), HTML formatting to match Prettier, cross-language rules, opt-in workspaces, SCSS, LSP.
- Status: genuinely production-usable and the strongest "one tool" story (lint + format + assist, zero-config defaults, Prettier-inspired formatter — see their "Differences with Prettier" doc), but at ~11M/week it is still the minority choice vs ESLint+Prettier. Type-awareness is inference-based (partial by design), not the tsc/tsgo checker.

### oxlint + tsgolint
- oxlint 1.x stable since 2025-06-10; 1.82.0 current. ~15.9M/week and the default in create-vite's TS templates.
- Type-aware linting (oxc.rs docs): "provided by tsgolint and is integrated into the Oxlint CLI and configuration system. Type-aware linting currently supports **59 out of 61 type-aware rules from typescript-eslint**." Enable via `npm i -D oxlint-tsgolint` + `oxlint --type-aware` or `"options": { "typeAware": true }`. LSP/VS Code supported. tsgolint builds programs with **typescript-go**, so it aligns with TS 7 rather than fighting it.
- The **"oxlint for speed + ESLint for type-aware" hybrid** is now a documented, mainstream pattern: `eslint-plugin-oxlint` (1.82.0) turns off ESLint rules oxlint already implements, and typescript-eslint's own FAQ points users to "oxlint's Integration > ESLint documentation". That said, with tsgolint now covering 59/61 type-aware rules, the pure-oxlint stack is what Vite's template now recommends.

### dprint / oxfmt (completeness)
- dprint 0.57.4, ~227K/week — a credible but niche formatter (plugin-based, strong in the Deno ecosystem). Not mainstream for Vite React apps.
- oxfmt 0.67.0 (Oxc's Prettier-style formatter, docs even include "Migrate from Prettier") — active but pre-1.0; too early to standardize on.

---

## Decision points

### DP1 — Lint engine (the big one, driven by this repo's typescript@7)
Options:
- **(a) oxlint + oxlint-tsgolint** — `npm i -D oxlint oxlint-tsgolint`; `.oxlintrc.json` with `plugins: ["react","typescript","oxc"]`, `options.typeAware: true`, rules-of-hooks/only-export-components. Works with TS 7 today with zero alias gymnastics; this is create-vite's direction and its README's production recommendation; type-aware coverage 59/61 tseslint rules; extremely fast; tiny config. Tradeoff: it is *the* minority-vs-ESLint choice (15.9M vs 113.7M weekly), fewer ecosystem plugins (no @tanstack/eslint-plugin-router/query), and tsgolint type-aware is still young (rule coverage/perf "continue to improve").
- **(b) ESLint 10 + typescript-eslint 8.70 + projectService** — the establishment stack; full strictTypeChecked depth, react-hooks 7 (incl. React Compiler rules), TanStack shared configs. Cost: **requires the npm-alias setup** (`typescript: npm:@typescript/typescript6@^6.0.2`, TS 7 as `@typescript/native: npm:typescript@^7.0.2`) because tseslint cannot load TS 7 at all; and you run TS 6's JS compiler inside lint while TS 7 checks the build — a real (if officially blessed) transitional wart. Formatting via Prettier + eslint-config-prettier.
- **(c) Biome 2.5** — one devDep for lint+format+assist, no TypeScript coupling, zero-config formatter, cross-file rules. Tradeoff: smallest community of the three, type-aware rules are inference-based (weaker than tsc/tsgo checking), TanStack ships 2.4.5 (slightly behind), and you'd format with Biome instead of Prettier.
- **(d) Downgrade to `typescript ~6.0.2`** (exactly what create-vite ships) and use (b) with no aliases. Simplest mainstream experience; tradeoff: gives up the 10x native compiler this repo deliberately adopted, and TS 6.x is a dead-end bridge release.

**Recommendation for this repo: (a) oxlint + oxlint-tsgolint**, keeping `tsc --noEmit` (TS 7) as the authoritative type check. It is the only option that is both TS7-native-compatible and officially templated today, and it matches the greenfield/minimal-tooling ethos. Choose (b) only if you specifically want strictTypeChecked-class depth or TanStack ESLint plugins; then accept the alias setup. Confidence: medium-high (the TS7/tseslint gap is temporary — tseslint is actively working on TS 7.1 support, so revisit in ~6 months).

### DP2 — Formatter
- **Prettier 3.9.6** — mainstream default (93M/week), zero drama, what TanStack pairs with ESLint; add `eslint-config-prettier` only if ESLint is the linter (oxlint/biome don't conflict with Prettier).
- **Biome format** — only sensible if DP1 = Biome; saves a tool, but couples format to lint choice.
- **oxfmt** — pre-1.0; skip for now.

**Recommendation: Prettier 3.9.6** regardless of linter choice (oxlint has no formatter; the two coexist by design). Confidence: high.

### DP3 — (only if ESLint chosen) config tier
- `recommended` — syntactic only; cheapest; wastes typescript-eslint's main value.
- `recommendedTypeChecked` + `projectService: true` — typescript-eslint's own documented default for typed projects; best value/cost.
- `strictTypeChecked` — maximum strictness; more opinionated rules, more suppressions for a solo project.
**Recommendation: `recommendedTypeChecked`** for this app; bump to strict later if it earns it. Perf note: typed lint ≈ one `tsc` pass (official guidance) — trivial at this codebase size. Confidence: high.

### DP4 — eslint.config.ts vs .js (minor, ESLint route only)
`eslint.config.ts` works on Node via `jiti` (>=2.2.0; current 2.7.0) as an extra devDep; Deno/Bun are native. **Recommendation:** `eslint.config.js`/`.mjs` (zero extra deps, JS precedence anyway) unless you want types in config strongly — then jiti is fine. Confidence: medium (genuine taste split in the community).

---

## What changed / got deprecated in the last ~12 months (recap)

- **ESLint 10** (2026-02-06): eslintrc removed — flat config only; several deprecated APIs removed.
- **TypeScript 6.0/7.0** (2026-03/2026-07): 6.0 = last JS-based release (bridge); 7.0 = native, 10x, **no API until 7.1**; `@typescript/typescript6` compat package + npm-alias side-by-side is the official transition; `@typescript/native-preview` superseded by `typescript@next` nightlies.
- **create-vite templates** swapped ESLint for oxlint and pin typescript ~6.0.2.
- **oxlint-tsgolint** reached the 7.0.x line (2026-07), bundling typescript-go — type-aware linting without the TS JS API, now recommended by Vite's own template README.
- **eslint-plugin-react-hooks v7** (flat presets, React Compiler rules in `recommended`).
- **Biome 2.5**: cross-language rules, 500+ rules, watch mode — solid but still v2 and still the alternative.
- **Nothing replaced Prettier**: still 3.x, still the default; dprint niche, oxfmt early.

---

## Sources

- npm registry (versions, dates, engines, peers; fetched 2026-09-13): https://registry.npmjs.org/eslint/latest (and equivalent for every package in the table)
- npm download counts: https://api.npmjs.org/downloads/point/last-week/{package}
- ESLint v10.0.0 release notes: https://github.com/eslint/eslint/releases (v10.0.0, 2026-02-06)
- ESLint config-file docs (eslint.config.ts / jiti >=2.2.0): https://eslint.org/docs/latest/use/configure/configuration-files
- typescript-eslint docs — typed linting + projectService: https://typescript-eslint.io/getting-started/typed-linting
- typescript-eslint docs — performance: https://typescript-eslint.io/troubleshooting/typed-linting/performance
- typescript-eslint FAQ (references oxlint hybrid): https://typescript-eslint.io/troubleshooting/faqs/general
- tseslint peer range: https://registry.npmjs.org/@typescript-eslint/parser (8.70.0, peer `typescript >=4.8.4 <6.1.0`)
- tseslint TS7 tracking: https://github.com/typescript-eslint/typescript-eslint/issues/10940 (maintainer quotes, 2026-07-09 / 2026-09-11); prototype PR https://github.com/typescript-eslint/typescript-eslint/pull/12803; TS7 load failure https://github.com/typescript-eslint/typescript-eslint/issues/12445
- TypeScript 7.0 announcement (2026-07-08; no-API quote, side-by-side/npm-alias recipe, CLI compatibility, native-preview supersession): https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- @typescript/typescript6: https://www.npmjs.com/package/@typescript/typescript6
- create-vite react-ts template files: https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts (package.json, _oxlintrc.json, README.md — README contains the oxlint-tsgolint recommendation)
- TanStack create-tsrouter-app templates: https://github.com/TanStack/create-tsrouter-app/tree/main/packages/create/src/frameworks/react (project/base/package.json, toolchains/eslint/package.json, toolchains/eslint/assets/eslint.config.js, toolchains/biome/package.json)
- @tanstack/eslint-config deps: https://registry.npmjs.org/@tanstack/eslint-config (0.4.0)
- oxlint type-aware docs (tsgolint, 59/61 rules, options.typeAware): https://oxc.rs/docs/guide/usage/linter/type-aware
- oxlint-tsgolint package (repo oxc-project/tsgolint, description): https://registry.npmjs.org/oxlint-tsgolint
- Biome v2.5 post: https://biomejs.dev/blog/biome-v2-5/ ; Roadmap 2026 (incl. "type-aware without tsc" achievement): https://biomejs.dev/blog/roadmap-2026/ ; blog index for timeline: https://biomejs.dev/blog/
- Prettier releases: https://github.com/prettier/prettier/releases (3.9.6 2026-07-21)
- eslint-config-prettier (peer eslint >=7): https://registry.npmjs.org/eslint-config-prettier
- eslint-plugin-react-hooks flat configs: https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/README.md
