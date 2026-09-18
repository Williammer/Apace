# Apace quality panorama: which missing dimensions earn a tool?

Date: 2026-09-13
Question (from user): "全景表格的完备度检查——单测覆盖率、端到端测试等缺失维度应列出；深入检查并按需调研应加维度。"

## TL;DR

Checked every candidate quality dimension against primary sources (official docs, npm registry, GitHub API, installed package types). Verdict per dimension:

| Dimension | Verdict | Trigger to revisit |
|---|---|---|
| Coverage thresholds | **Adopt now** (config exists, 6 lines missing) | — |
| CI (GitHub Actions) | **Adopt now** (highest quality-per-effort) | — |
| a11y lint rules | **Adopt now — free** (already installed, just not enabled) | — |
| CJK font subsetting | **Adopt** (cn-font-split; the only user-facing quality hole: 46 MB of TTFs) | — |
| E2E (Playwright) | **Adopt next** — one runner covers E2E + component + axe + visual diff | First deploy, or RSVP flows churn |
| Vuln scanning | Adopt with CI (osv-scanner; works where `npm audit` is broken) | CI existing |
| Dependency updates | Adopt with CI (Renovate `config:semverAllWeekly`, 5 lines) | CI existing |
| Component/DOM tests (jsdom/RTL, vitest browser mode) | **Skip** — Playwright story-gallery covers it; vitest docs themselves point there | Need for a fast component loop outside E2E |
| Visual regression | Skip standalone — free add-on once Playwright exists | First visual bug / polish phase |
| Bundle-size budget (size-limit) | Skip | Public deploy or first bundle regression |
| PWA/offline packaging | Skip | Public deploy + flaky-network users |
| i18n tooling | N/A — Chinese-first by design | Second locale |

Two corrections to the gap list: (1) the installed coverage package is `@vitest/coverage-v8@4.1.11` matching `vitest@4.1.11` (verified via `node -e` on installed `package.json`s) — not v5; vitest 5.0.0 is now `latest` on npm but 4.1.11 is the current v4 line, and the thresholds syntax below is verified from the installed v4 types. (2) react-doctor's oxlint plugin is not just "12 state/effect rules" — the installed package carries **906 rule keys including the full jsx-a11y port**, so the a11y gap is an enable-list, not a new dependency.

---

## 1. Coverage thresholds — finish what's already half-built

State: `test:coverage` script + `@vitest/coverage-v8` installed; `vite.config.ts` has `coverage.all/include/exclude` but no thresholds, so coverage is informational only.

Verified from the installed vitest 4.1.11 type definitions (`node_modules/vitest/dist/chunks/reporters.d.DtoKVV2s.d.ts`, `interface Thresholds`; doc example included in the types):

```ts
thresholds: {
  functions: 95,
  branches: 70,
  perFile: true,
  autoUpdate: true,
  'src/utils/**.ts': { lines: 100, statements: 95 }, // glob-keyed overrides
}
```

- Keys: `statements` / `functions` / `branches` / `lines` (numbers), plus `100?: boolean` (sets all to 100), `perFile?: boolean`, `autoUpdate?: boolean | ((n) => number)`.
- Glob keys take `Pick<Thresholds, 100 | 'statements' | 'functions' | 'branches' | 'lines'>` and override the global set for matching files.
- Missing a threshold **sets the process exit code to 1** (docstring on `BaseCoverageProvider.reportThresholds` in `node_modules/vitest/dist/coverage.d.ts`), so it gates `npm run test:coverage` in CI for free.
- `autoUpdate: true` rewrites the numbers in the config upward when coverage rises — the same ratchet philosophy as the committed fallow baselines.
- v8 provider needs no config (`provider: 'v8'` is the default; [vitest coverage guide](https://vitest.dev/guide/coverage)); since v3.2 it uses AST-based remapping so accuracy equals istanbul.

Recommended minimal config for Apace — note the trap: `all: true` + `include: src/**/*.{ts,tsx}` counts untested `.tsx` UI files as 0%, so a *global* threshold would insta-fail; scope the ratchet to the tested surface:

```ts
// vite.config.ts -> test.coverage (add to existing block)
thresholds: {
  autoUpdate: true,
  'src/lib/**/*.ts': { lines: 99, branches: 95, functions: 99 }, // paste today's actuals from one coverage run
},
```

Conflict with verify gate: none — `npm test` (plain) stays in the pre-commit gate for speed; CI additionally runs `npm run test:coverage` to enforce the ratchet.

## 2. CI — one workflow reusing the existing gate

The repo pushes to `github.com:Williammer/Apace.git` but has no `.github/workflows`. Three CI-specific facts verified from primary sources:

1. **husky**: the `prepare: husky` script runs on `npm ci`. Husky's own docs ("CI server and Docker", [typicode.github.io/husky/how-to.html](https://typicode.github.io/husky/how-to.html)) say to avoid installing hooks on CI with `env: HUSKY: 0`. Without it the install is harmless (checkout provides `.git`), but the env var is the documented, clean answer.
2. **fallow audit semantics**: `fallow audit` is a changed-file gate — "Fails only on findings the change introduces" against a base ref ([fallow README, Commands / CI](https://github.com/fallow-rs/fallow)). Apace's `.fallowrc.json` sets `audit.base: "HEAD"`, i.e. working tree vs HEAD — exactly right pre-commit, but **vacuous on a fresh CI checkout** (worktree == HEAD ⇒ empty diff ⇒ trivial pass). The meaningful CI gate is the committed-baseline ratchet: `npm run audit:code` (plain `fallow` full pipeline against `fallow.health.baseline.json` / `fallow.dupes.baseline.json`). If PRs are used later: `fetch-depth: 0` + `fallow audit --base origin/main` (README's CI section shows the action and the fetch-depth requirement).
3. **Node**: local dev is v22.22.3; `actions/setup-node@v4` with `node-version: 22` and `cache: npm` ([actions/setup-node](https://github.com/actions/setup-node)).

`.github/workflows/verify.yml` (whole file):

```yaml
name: verify
on:
  push:
    branches: [main]
  pull_request:
env:
  HUSKY: 0
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run verify          # lint -> fallow audit (vacuous here, cheap) -> prettier -> test -> build
      - run: npm run audit:code      # baseline ratchet — the real fallow gate in CI
      - run: npm run test:coverage   # threshold ratchet from section 1
```

Effort: ~20 lines, no gate changes. This is the keystone — it also gives osv-scanner and Renovate/Dependabot somewhere to hang.

## 3. CJK font subsetting — the only user-visible quality hole

Measured locally: `dist/assets/` ships two raw TTFs — 仓耳今楷05-W03 26.98 MB + W05 18.84 MB = **45.8 MB**, wired by two `@font-face` rules in `src/index.css` (`format('truetype')`), **zero `unicode-range`** in the built CSS. For a product whose pitch is speed of reading, a first-visit font download measured in tens of MB is the largest quality defect in the repo.

Tool survey (npm registry + GitHub API, fetched 2026-09-13):

| Tool | Latest | Last publish | Repo state | Approach |
|---|---|---|---|---|
| [cn-font-split](https://github.com/KonghaYao/cn-font-split) | 7.4.3 | 2026-06-12 | active (1.2k stars, Apache-2.0) | Rust/HarfBuzz smart chunking of the whole font into `unicode-range` woff2 pieces |
| [glyphhanger](https://github.com/zachleat/glyphhanger) | 6.0.0 | 2026-06-05 | active under zachleat (filamentgroup original archived 2021) | subsets to glyphs found in **given content/URLs** |
| [fontmin](https://github.com/ecomfe/fontmin) | 1.1.1 | 2025-08-13 | maintenance-only | subsets to a **given glyph set** |

The decisive fact: Apace renders **arbitrary user text** (any Chinese PDF/EPUB the learner drops in), so content-based subsetting (glyphhanger, fontmin) is the wrong shape — any unseen character falls back mid-sentence to Kaiti. The standard approach for full-coverage CJK webfonts is `cn-font-split`: it splits the *entire* font into many small `unicode-range` woff2 chunks plus a generated CSS; the browser downloads only the chunks covering the glyphs actually rendered. README (v7, "Rust speed"): native WASM/Rust subsetting ("2 MB font in 50 ms"), ttf/otf/woff2 input, deterministic cross-platform output, and an official **vite-plugin-font** for Vite/Nuxt/Next/webpack integration.

Minimal wiring (one-time, not a dev dependency of the app):

```bash
npx cn-font-split -i fonts/仓耳今楷05-W03.ttf -o fonts-out/w03
npx cn-font-split -i fonts/仓耳今楷05-W05.ttf -o fonts-out/w05
```

Replace the two `@font-face` blocks in `src/index.css` with the generated `result.css` contents (same `font-family: '仓耳今楷05'`, W03 → weight 400, W05 → 700), keeping the existing `Kaiti SC` fallback stack so text renders instantly in the fallback while chunks stream in. Local-first is unaffected — chunks are static assets in `dist`, cached after first use; IndexedDB content never touches this. Expected effect: initial font transfer drops from ~46 MB to at most a few MB (only the chunks for the glyphs on screen), and each new text pulls a handful of small chunks.

Verify-gate interaction: none — assets only. Add a size check only if desired later (section 8).

## 4. E2E — Playwright is the lazy-correct choice, more than ever

Facts (2026-09-13):

- `@playwright/test` latest is **1.63.x** (registry.npmjs.org), Node engines `>=20`.
- Dev-server integration is built in: `webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: !process.env.CI }` ([playwright.dev/docs/test-webserver](https://playwright.dev/docs/test-webserver)) — no backend needed, exactly matches a local SPA.
- **Component testing was rearchitected**: the experimental `@playwright/experimental-ct-*` packages "have been removed and are no longer published"; the replacement is a story-gallery page served by *your own* dev server driven by the built-in `fixtures.mount()` of plain `@playwright/test`, scaffoldable via `npx playwright init-skills` ([playwright.dev/docs/test-components](https://playwright.dev/docs/test-components)). One runner now covers E2E, component tests, visual regression (`toHaveScreenshot` on mounted stories), and axe scans.
- a11y in E2E: official pattern is `@axe-core/playwright` — `new AxeBuilder({ page }).analyze()` and assert `violations` equals `[]`, optionally `.withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])` ([playwright.dev/docs/accessibility-testing](https://playwright.dev/docs/accessibility-testing)).

Verdict: adopt — but not today. The timing-critical RSVP loop (50–200 ms/word), keyboard shortcuts, and Dexie persistence are precisely the things node-env unit tests can't catch, and Playwright's clock/trace tooling is built for them. Minimal adoption when the trigger fires (first deploy, or the reader flows start churning):

```bash
npm i -D @playwright/test
npx playwright install chromium        # single browser; add projects later if needed
```

`playwright.config.ts`: `testDir: 'e2e'`, `webServer` as above, `use: { baseURL: 'http://localhost:5173' }`. First spec: load a lesson, start a session, assert the word surface updates and pauses. CI adds `npx playwright test` after `npm run verify` (Playwright browsers need `npx playwright install --with-deps chromium` on ubuntu-latest). Keep E2E out of the pre-commit gate (runtime cost); run on demand and in CI.

## 5. a11y — the rules are already installed; only the enable-list is missing

The task brief assumed react-doctor's oxlint plugin "partially covers React a11y anti-patterns". Primary-source reality is stronger:

- Installed `oxlint-plugin-react-doctor@0.9.14` (repo [millionco/react-doctor](https://github.com/millionco/react-doctor), 14.8k stars, pushed 2026-09-13) README: the package "owns the rule implementations (**287 rules** across architecture, performance, correctness, security, **accessibility**, bundle-size, framework-specific, `react-builtins`, and `a11y` buckets)", and the `react-builtins/` + `a11y/` buckets contain "100 rules ported from oxc-project/oxc's `rules/{react,react_perf,jsx_a11y}/`" covering "every rule React Doctor previously consumed via oxlint's built-in `react/*` and `jsx-a11y/*` plugins (now sourced natively as `react-doctor/*`)".
- Probing the installed bundle directly (`import('oxlint-plugin-react-doctor')`) returns **906 rule keys**, ~131 a11y-flavored, including the classic jsx-a11y set: `alt-text`, `aria-props`, `aria-role`, `aria-unsupported-elements`, `html-has-lang`, `no-autofocus`, `click-events-have-key-events`, `interactive-supports-focus`, `no-noninteractive-tabindex`, `no-redundant-roles`, `heading-has-content`, `anchor-is-valid`, `media-has-caption`, `label-has-associated-control`, …
- Apace's `.oxlintrc.json` enables 11 of these — all state/effect hygiene, **zero a11y**. (Separately, installed oxlint 1.82 still ships a built-in jsx-a11y plugin — `--jsx-a11y-plugin` in `--help` — but react-doctor's port supersedes it per the README quote above.)

Incremental add (no new dependency, consistent with the existing `react-doctor/*` namespace, warn severity like the rest):

```jsonc
// .oxlintrc.json -> rules (add)
"react-doctor/alt-text": "warn",
"react-doctor/aria-props": "warn",
"react-doctor/aria-role": "warn",
"react-doctor/aria-unsupported-elements": "warn",
"react-doctor/html-has-lang": "warn",
"react-doctor/heading-has-content": "warn",
"react-doctor/anchor-is-valid": "warn",
"react-doctor/no-autofocus": "warn",
"react-doctor/no-redundant-roles": "warn",
"react-doctor/click-events-have-key-events": "warn",
"react-doctor/interactive-supports-focus": "warn"
```

Run `npx oxlint`, fix or prune until clean. What lint can't see (focus behavior, contrast, screen-reader reality on the RSVP surface) is covered later by axe-in-E2E (section 4) — that's the correct split: static rules now, runtime scan when Playwright lands.

## 6. Component/DOM tests (jsdom + RTL vs vitest browser mode) — skip both

What official docs say now:

- Vitest's [browser-mode docs](https://vitest.dev/guide/browser/) recommend real-browser component testing over DOM simulation, with `vitest-browser-react` for rendering, `page`/`userEvent` locators, and built-in jest-dom-style assertions (the docs explicitly recommend *not* using `@testing-library/user-event` because it simulates events).
- But Vitest's own ["Why Browser Mode" page](https://vitest.dev/guide/browser/why.html) still carries the caveat that browser mode is "in its early stages of development" and "recommended that users augment their Vitest browser experience with a standalone browser-side test runner like WebdriverIO, Cypress or **Playwright**" — and browser mode in CI requires a playwright/webdriverio provider anyway.
- Playwright's story-gallery component testing (section 4) delivers real-browser component tests through the same runner as E2E, with no second framework and no `ctViteConfig` to mirror (that miralling was why the experimental packages died, per the migration notes).

At 31 src files with pure logic already under vitest in `environment: 'node'`, adding jsdom+RTL or `@vitest/browser-playwright` buys a second component-testing stack that Playwright will subsume. Verdict: **skip**; trigger = wanting a fast per-component iteration loop outside E2E (then `@vitest/browser-playwright@4.1.11` + `vitest-browser-react` is the documented pairing for vitest 4.1.11, versions verified on npm).

## 7. Visual regression — a checkbox inside Playwright, not a dimension of its own

Playwright's `toHaveScreenshot()` is the whole tool ([component-testing docs](https://playwright.dev/docs/test-components) show it on mounted stories; there is a dedicated [visual comparisons guide](https://playwright.dev/docs/test-screenshots)). Baselines are machine/ rendering-dependent, so it earns its keep only in CI on one fixed runner. Verdict: skip now; when Playwright exists, add per-story screenshots during the "impeccable" polish phase or after the first visual-regression bug.

## 8. Bundle-size budget — vite already warns; the real payload was fonts

- Vite 8 ships `build.chunkSizeWarningLimit` (default **500 kB**; verified in installed `node_modules/vite/dist/node/index.d.ts`). Today's `dist`: `index-*.js` 951 kB (already over the default — it warns), `pdf.worker.min-*.mjs` 1.26 MB, CSS 34 kB. The warning is non-fatal.
- [size-limit](https://github.com/ai/size-limit) (13.1.1, pushed 2026-09-12 — very active) is the standard failing gate: `npm i -D size-limit @size-limit/file` + a `size-limit` array in package.json (`path: 'dist/assets/index-*.js'`, `limit: '… kB'`) + `"size": "npm run build && size-limit"`. Its `time` preset runs headless Chrome — noise for a solo repo.

Verdict: skip for now. The 951 kB JS is a known quantity (pdfjs + jszip + dexie dominate) and nothing deploys yet; the acute payload problem is the 46 MB of fonts, solved in section 3. Trigger to adopt size-limit: first public deploy, or the day a dependency bump meaningfully moves the JS. Lazy pre-step available today at zero cost: set `build.chunkSizeWarningLimit: 1000` in vite.config.ts so the warning reflects an intentional budget rather than a default you already exceed.

## 9. Vulnerability scanning — osv-scanner, precisely because `npm audit` is broken here

`npm audit` fails in this environment because the configured registry mirror (`registry.npmmirror.com`) does not implement the bulk advisories endpoint. [osv-scanner](https://github.com/google/osv-scanner) (Google, 11k stars, pushed 2026-09-12) does not use that endpoint at all: it is a Go binary that parses `package-lock.json` **locally** and matches it against the OSV.dev database (npm is a first-class ecosystem; deps.dev is used for graph resolution; `--offline --download-offline-databases` supports fully local scanning). So the mirror is irrelevant to it.

Two integration options:

- Local, now: `brew install osv-scanner` then `osv-scanner scan source -r .` (reads the lockfile, prints vulnerabilities; license scan with `--licenses="MIT,Apache-2.0"` is a free bonus).
- CI, once section 2 exists: the official reusable workflows in [google/osv-scanner-action](https://github.com/google/osv-scanner-action) (v2.3.8) — a scheduled full scan reporting to Code Scanning, and a PR scan that fails only on newly introduced vulnerabilities. One caveat for this network context: the online mode needs reachability of `api.osv.dev`; if that is flaky, the offline-database mode is the documented fallback.

Verdict: adopt with CI (a 5-line workflow job); until then an occasional local run is enough for a not-yet-deployed app.

## 10. Dependency updates — Renovate weekly-grouped or Dependabot, pick one, later

- Dependabot: built into GitHub, config is `.github/dependabot.yml` starting `version: 2` + `updates: [{ package-ecosystem: "npm", ... }]` ([GitHub Docs, dependabot.yml options](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file)). Zero infrastructure, but one PR per update by default.
- Renovate: one `renovate.json` — the documented full preset [`config:semverAllWeekly`](https://docs.renovatebot.com/presets-config/) is "preserve SemVer ranges and update everything together once a week" (one grouped PR per week, lockfile maintenance included). Needs the Mend-hosted app or a self-run job.

For a solo dev, one weekly grouped PR (Renovate) is strictly less annoying than N separate PRs; Dependabot wins only if you don't want to install the GitHub app. Verdict: add alongside CI, not before — with `npm run verify` as the check that validates each update PR. Trigger if you'd rather wait: the first time a stale dependency actually bites.

## 11. PWA / offline packaging — skip

The app is already local-first by architecture (Dexie/IndexedDB content, self-hosted fonts, no network APIs). A service worker would add installability and asset caching — [vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) is current (1.3.0, 2026-05-05) — but nothing deploys and there are no users on flaky networks yet. Note for later: post-split font chunks (section 3) are exactly the kind of asset a SW precaches well. Trigger: public deployment, or a real offline-first requirement on first load (today's offline story is "data yes, shell no").

## 12. i18n tooling — N/A

Single-locale Chinese UI by product decision (Chinese-first reader). No extraction, no ICU tooling. Trigger: a second locale is ever requested.

## 13. Sweep — anything else a minimal 2026 panorama includes

Name-only dispositions (checked against the stack, not deep-dived where obviously N/A):

- **Property-based tests** (fast-check) for graphemes/session math — optional garnish; stryker already kills weak assertions on those pure functions. Trigger: a reproduced edge-case bug in segmentation/timing math.
- **Runtime perf profiling** — no Lighthouse/CI budget needed; note the installed react-doctor CLI itself records Chrome DevTools performance traces against a running app (`npx react-doctor scan http://localhost:5173`, README) — useful ad-hoc for RSVP jank without adopting anything.
- **Error telemetry** (Sentry et al.) — N/A: local-first app, no telemetry by design.
- **Commit linting / release automation / changelog** — overkill for solo trunk development with no releases. Trigger: published releases.
- **CodeQL** — marginal for a browser SPA; osv-scanner covers the dependency surface that matters here.
- **Bundle analyzer** — `size-limit --why` (Statoscope/esbuild) already covers this if section 8 is ever adopted.
- **Browser matrix** (Firefox/WebKit) — a Playwright `projects:` entry, one line each, once E2E exists and a non-Chromium user appears.
- **Type coverage / dead code / mutation / formatting / lint** — already covered (tsgolint, fallow, stryker, prettier, oxlint).

## Prioritized action list

1. **CI workflow** (section 2) — 20 lines, zero gate changes, makes every existing gate durable; prerequisite for osv-scanner and Renovate.
2. **Coverage thresholds** (section 1) — 6 lines in `vite.config.ts`, glob-scoped to `src/lib`, `autoUpdate: true`; enforced by CI via `npm run test:coverage`.
3. **Font subsetting with cn-font-split** (section 3) — one-time conversion of the two TTFs to `unicode-range` woff2 chunks; 45.8 MB → a few MB initial. The single biggest user-facing quality win available.
4. **Enable the installed a11y rules** (section 5) — zero dependencies, ~11 rule lines in `.oxlintrc.json`. (Cheapest item on the list; do it with #1 or #2.)
5. **Playwright E2E** (section 4) — when the reader flows stabilize or before first deploy; brings axe scans, component stories, and visual diffs along for free.
6. **osv-scanner action + Renovate `config:semverAllWeekly`** (sections 9–10) — one small workflow each, after CI exists.

Explicitly not adding, with triggers: jsdom/RTL and vitest browser mode (→ fast component loop needed), standalone visual regression (→ first visual bug), size-limit (→ deploy or bundle regression), PWA (→ deploy + offline users), i18n (→ second locale), `npm audit` (permanently — broken by mirror; osv-scanner replaces it).
