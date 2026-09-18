# Should Apace adopt fallow for code quality?

Date: 2026-09-13
Question (from user): "研究这个代码工具对Apace的代码质量的帮助，以及是否建议安装和安装的方式。" (source: https://github.com/fallow-rs/fallow)

## TL;DR

**Adopt — minimally.** fallow is a Rust-native static analyzer for TypeScript/JavaScript (MIT, free static layer, npm-distributed) that finds what none of Apace's tools can: unused exports/files/dependencies, circular deps, duplication, complexity hotspots, and design-system CSS token drift — that last one targets exactly Apace's centralized `src/index.css` token system and the drift class already documented in `TopBar.tsx`. Cost of adoption is near zero (one devDependency, zero-config first run, milliseconds per run, deterministic). Install it as a devDependency with one npm script and run it on demand; skip the CI action (Apace has no CI), the MCP/LSP hooks, `--type-aware`, and the paid runtime layer.

## What fallow is (primary sources)

[fallow-rs/fallow](https://github.com/fallow-rs/fallow) — "Codebase intelligence for TypeScript and JavaScript." One Rust binary (built on oxc, per repo topics) that reads the repo as a single dependency graph — import edges through styling tokens — and reports (README, "What fallow reports"):

- Unused files, exports, types, enum/class members, and dependencies; circular deps and re-export cycles
- Code duplication (suffix-array detector covering JS/TS **and CSS-family stylesheets**)
- Complexity hotspots and a 0–100 health score
- Architecture boundary violations (`bulletproof`, `layered`, `hexagonal`, `feature-sliced` presets)
- **Design-system styling drift for CSS and CSS-in-JS**
- A changed-file PR gate (`fallow audit`) that fails only on findings a change introduces — legacy backlog doesn't block day one
- Auto-fix with dry-run preview; opt-in security candidates

Key design claims (README): default analysis is syntactic and independent of Node.js and the TypeScript compiler; 100+ built-in framework plugins detect entry points so the first run needs no config; runs are deterministic with stable fingerprints; exit 0/1 both mean success (1 = findings), 2 = real error. Explicit non-overlap: the `--type-aware` pass "does not replace `tsc --noEmit` or Oxlint" and "does not emit compiler diagnostics or duplicate local typed lint rules."

Maturity (GitHub API + npm registry, fetched 2026-09-13):

| Signal | Value |
|---|---|
| Stars / forks / open issues | 4,495 / 157 / 14 |
| License / language | MIT / Rust |
| Created | 2026-03-17 (~6 months old) |
| Last push | 2026-09-13 (today) — active |
| Contributors | 35 |
| Recent releases | v3.22.0 (09-01) → v3.25.0 (09-11): ~5 releases in 10 days |
| npm `fallow` | 3.25.0, 3.75M downloads last month, 795K last week |
| Platforms | darwin-arm64/x64, linux-x64/arm64 (gnu+musl), win32-x64/arm64 binaries (npm optionalDependencies) |
| Requires | Node >= 22 for the npm launcher (Apace runs v22.22.3 — OK) |

Docs at [docs.fallow.tools](https://docs.fallow.tools) (quickstart verified). Business model is open-core: the static layer above is free/MIT; "Fallow Runtime" (production execution evidence) is a paid add-on Apace would never need — and telemetry is off by default ([docs](https://docs.fallow.tools), README). Note: zread MCP returned "repo not found" — index lag, not a signal; GitHub API confirms everything above.

## Fit with Apace's stack

Direct fit. fallow targets exactly Apace's ecosystem (TypeScript + React + Vite; the README's own benchmark example is a `fallow audit` run on the vitest monorepo, and one benchmark project is `vite` itself). It is distributed via npm as a devDependency with platform binaries — the Rust implementation never touches Apace's build; only the launcher does. Apace has no Rust anywhere, and none is needed: `npm install --save-dev fallow` is the whole story.

Two Apace-specific hooks:

1. **Design-system drift.** Apace's styling is deliberately centralized in `src/index.css` (6 theme families × light/dark custom properties; zero UI deps). fallow's styling-drift analysis covers CSS-family stylesheets and CSS-in-JS — the exact class of drift already found in this repo (`src/components/TopBar.tsx:8-13` hardcodes 12 hex values duplicating index.css tokens; see `specs/research/apace-for-ponytail.md`).
2. **Solo-dev deletion confidence.** The README's framing — "code nobody dares to delete, because deleting means proving a negative" — is a solo-repo problem: no teammate remembers why an export exists. `fallow dead-code --trace src/file.ts:symbol` proves a symbol is unused before deleting it.

Scale check: Apace has 28 source files in `src/`. fallow will run in milliseconds; it will not become a workflow burden. If anything, the finding count will be small — which is fine; the tool is cheap enough that "occasionally useful, never annoying" is a winning trade at zero config.

## Overlap with existing tools

| Existing tool | What it covers | Overlap with fallow |
|---|---|---|
| `tsc --noEmit` (strict, `noUnusedLocals`, `noUnusedParameters`) | Type errors, unused *locals* | None. `noUnusedLocals` cannot see cross-file unused **exports**, unused files, or unused **dependencies**; fallow explicitly does not emit compiler diagnostics (README, "Optional TypeScript semantic evidence") |
| Vitest 4 | Behavioral correctness | None — runtime tests vs. static structure |
| Stryker mutation (`npm run mutation`) | Test-suite strength on `src/lib/**` | None — measures tests, not the codebase graph |
| `vite build` | Bundling, resolution errors | None — tree-shaking silently drops dead code, it doesn't report it |

Apace currently has no lint step and no CI (`.github/workflows` absent), so there is no config or pipeline to conflict with. fallow adds one optional config file (`.fallowrc.json`, only if the first run shows false positives on generated files) and does not touch vite.config.ts or stryker.config.json. It replaces nothing; the nearest incumbents are knip (unused code) and jscpd (duplication), neither installed here — and `npx fallow migrate` exists if either ever shows up.

The one genuine gap fallow fills that nothing else in the repo can: **cross-file dead code, unused dependencies, duplication, complexity hotspots, and CSS token drift.**

## Install verdict + exact steps

Verdict: install as a devDependency, run on demand. Lazy setup — three steps, verified against the [README quick start](https://github.com/fallow-rs/fallow#quick-start) and [docs quickstart](https://docs.fallow.tools/quickstart):

```bash
npm install --save-dev fallow
```

First run, zero config (framework plugins auto-detect Vite/React entry points):

```bash
npx fallow                      # full pipeline: dead code + duplication + health
npx fallow dead-code            # cleanup candidates (unused exports/files/deps, cycles)
npx fallow fix --dry-run        # preview auto-fixes before applying
```

If (and only if) the first run flags generated files, scaffold a config — `npx fallow recommend` detects the stack and prints a proposal; read-only, nothing changes until you save it (README, "Your first run"):

```jsonc
// .fallowrc.json — only the patterns you actually need, e.g.:
{
  "$schema": "./node_modules/fallow/schema.json",
  "ignorePatterns": ["**/*.generated.ts"]
}
```

Then one npm script in `package.json`:

```json
"audit:code": "fallow"
```

Deliberately skipped (add when the trigger exists):
- **GitHub Action** (`fallow-rs/fallow@v3`) — Apace has no CI; add when a workflow exists.
- **`fallow audit` PR gate / git hooks** — solo repo, no PR flow to gate.
- **`--type-aware`** — slower; tsc strict already covers type identity questions fallow uses it for. Enable only if a refactor needs exact cross-file symbol-impact evidence (`fallow dead-code --type-aware --symbol-impact`).
- **Fallow Runtime (paid)** — Apace is a local SPA with no production traffic to harvest.
- **MCP server / LSP / VS Code extension** — agent-tooling bloat for this repo's workflow; the CLI + JSON contract (`--format json`) is enough.

## Risks

- **Young project, fast churn.** Created 2026-03-17; already at 3.25.0 with ~5 releases in early September. Active is good, but expect frequent changelogs and occasional major bumps. Mitigated by pinning the devDependency (npm lockfile does this) and by the tool being stateless — delete it and nothing remains but a config file.
- **Semver-major drift.** The Action wrapper (`@v3`), the npm CLI (3.x), and crates.io `fallow-core` (2.32.1) version independently — cosmetic confusion when reading issues/docs, no functional impact for npm consumers.
- **Open-core model.** Free static layer vs. paid runtime layer means the vendor has commercial incentive to upsell; the README is explicit about which is which, and everything Apace needs is in the free layer.
- **Platform support.** Full: darwin-arm64 (Apace's machine), darwin-x64, linux gnu/musl, win32 x64/arm64. Not a risk.
- **Node >= 22.** Apace is on v22.22.3 — meets it, but a future CI or collaborator on Node 20 would fail the launcher. Worth one line in CLAUDE.md if the team ever grows.
- **False positives on first run.** The docs' own framing ("findings on a first run usually mean fallow is missing an entry point… or is analyzing generated files") — expect a few minutes of triage once, then `fallow recommend` output handles it. Exit codes are sane (0/1 success, 2 error), so scripting around it is safe.
- **Not abandoned.** Last push 2026-09-13 (today), 35 contributors, 3.75M monthly npm downloads, 4.5k stars at six months old — currently the opposite of a maintenance risk, though the recency cuts both ways (track record is short).

## Update 2026-09-13: re-assessment after the lint stack landed

Apace has since added: oxlint 1.82 + `oxlint-tsgolint` (type-aware, react/typescript/oxc plugins, `npm run lint`, runs green in 0.39s), prettier 3.9.6, husky pre-commit → `npm run verify` (lint → format check → test → build), and `tsc -b` in build. None of this overlaps fallow: oxlint is a **per-file** linter — it cannot see cross-file unused exports/files/dependencies, cycles, duplication, or CSS token drift, and `--type-aware` mode in fallow stays skippable (tsgolint + strict tsc already own type-identity questions). Verdict unchanged: adopt.

What changes is the **integration method**, because a gate now exists:

1. `npm install --save-dev fallow`
2. Triage run: `npx fallow` — fix findings or add `.fallowrc.json` `ignorePatterns` (likely candidate: `assets/teach/course.css`, a teaching asset outside `src/` that fallow's CSS duplication/drift scan may flag)
3. Add script: `"audit:code": "fallow"`
4. Only after triage is clean, wire the changed-file gate into verify: `npm run lint && npx fallow audit && prettier --check . && npm test && npm run build`. Use `fallow audit` (fails only on findings a change introduces), never bare `fallow` — bare exits 1 on any legacy finding and would block every commit.

Related notes: react-doctor stays CLI-form on demand (`specs/research/react-doctor-report.md`); crap-typescript stays skipped (`specs/research/crap-typescript-for-apace.md`). The one gap all three evaluations keep pointing at is untested `src/lib` files — tests, not tools.

## Landed 2026-09-13: final design and two lessons learned

Installed and wired. Triage outcome: all 7 dead-code findings were unused `export` keywords on internally-used symbols (BAND_CJK/BAND_LAT, DEFAULT_THEME, setTheme, RangeBar, DEFAULT_FONT, Progress interface, theme's `Mode` — which also resolved the cfg↔theme duplicate-export collision); un-exported, zero deletions. `assets/teach/**` ignored in `.fallowrc.json` as teaching assets. `npm run audit:code` = full report on demand.

**Lesson 1 — audit's default base is wrong for pre-commit.** Default base = merge-base vs `origin/main`, so the whole unpushed pile plus uncommitted WIP counts as "the changeset" and every WIP complexity hotspot reads as newly introduced. Fixed with `"audit": {"base": "HEAD"}` in `.fallowrc.json` — the changeset becomes exactly what this commit changes.

**Lesson 2 — complexity debt needs a ratchet, not triage.** The WIP genuinely introduces complexity (Reader.tsx cognitive 50, Train.tsx 40, parseEpub 39 — real refactoring work, not clearable in a triage pass). Baselined it: `fallow.health.baseline.json` + `fallow.dupes.baseline.json` at repo root (committed; `*.baseline.json` added to `.prettierignore`), wired as `audit.healthBaseline`/`audit.dupesBaseline`. Dead-code stays un-baselined on purpose: it is at zero, so any new dead code fails the gate immediately. To tighten the ratchet after a refactor: re-run `fallow health --save-baseline fallow.health.baseline.json`.

Final verify chain: `lint (oxlint+tsgolint+react-doctor) && fallow audit && prettier --check && vitest && tsc -b && vite build`. Proven green end-to-end; the only intermittent red during installation was prettier on two files being edited concurrently in the working tree — the gate catching live WIP, which is the gate working.

## Sources

- Repo/README (primary): https://github.com/fallow-rs/fallow — capabilities, quick start, commands, exit codes, type-aware scope, CI, benchmarks, license
- Docs (primary): https://docs.fallow.tools/quickstart — golden path, config via `recommend`, VS Code/CI/MCP branches
- GitHub API (primary): `api.github.com/repos/fallow-rs/fallow` (stars 4,495, forks 157, open issues 14, created 2026-03-17, pushed 2026-09-13, MIT, Rust), `/releases` (v3.22.0–v3.25.0, Sept 2026), `/contributors` (35)
- npm registry (primary): `registry.npmjs.org/fallow/latest` (3.25.0, MIT, engines node>=22, platform optionalDependencies incl. darwin-arm64 + win32-x64); `api.npmjs.org/downloads/point/last-month|last-week/fallow` (3.75M/month, 795K/week)
- Apace local: `package.json` (scripts, deps, no CI), `tsconfig.json` (`strict`, `noUnusedLocals`/`noUnusedParameters` — locals only), `stryker.config.json`, `src/` file count (28), Node v22.22.3, no `.github/workflows`
- Sibling research: `specs/research/apace-for-ponytail.md` (TopBar.tsx token drift, zero-UI-dep rule)
- Secondary (capability summary only, consistent with README): dev.to author write-up, trendshift.io repo 45774
