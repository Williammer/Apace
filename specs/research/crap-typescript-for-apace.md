# Would crap-typescript help Apace's code quality, and should we install it?

Date: 2026-09-13
Question (from user): "研究 https://github.com/fabian-barney/crap-typescript 这个代码工具对 Apace 的代码质量的帮助，以及是否建议安装和安装的方式。"

## TL;DR

**Skip.** crap-typescript is a healthy, actively maintained tool that computes
per-function CRAP scores (cyclomatic complexity combined with Istanbul
coverage) — but for Apace it is a strict subset of the signal Stryker already
installed here gives: mutation testing verifies the tests actually kill
defects, CRAP only knows a line executed. Both tools would point at the same
single gap (10 of 12 `src/lib` files have no tests at all), and at 27 files /
2.8k LOC the codebase is far below the scale where a cheap CRAP pre-filter
for Stryker pays for itself. Write tests for the untested lib files first;
revisit CRAP only if mutation runs become slow enough to need triage.

> 中文一句话：**不建议安装。** Stryker（已装好）给出的变异测试信号严格强于
> CRAP 这种"复杂度 × 覆盖率"的静态启发式；Apace 当前唯一的短板是
> `src/lib` 12 个文件里只有 2 个有测试，两个工具都会指向同一件事，而 CRAP
> 的信息量更弱。先补测试，别加工具。

## What crap-typescript is (primary source: the repo itself)

A monorepo (github.com/fabian-barney/crap-typescript, created 2026-04-03,
Apache-2.0) publishing four npm packages under the `@barney-media` scope
(README, github.com/fabian-barney/crap-typescript):

- `@barney-media/crap-typescript-core` — analysis engine, CLI orchestration,
  coverage detection, report formatting (`packages/core` in the repo)
- `@barney-media/crap-typescript` — the `crap-typescript` CLI binary
- `@barney-media/crap-typescript-vitest` — Vitest adapter (`withCrapTypescriptVitest`)
- `@barney-media/crap-typescript-jest` — Jest adapter

**It is a standalone CLI + test-runner adapters, not an ESLint plugin.**

The metric, per `packages/core/src/crapScore.ts` and the README:

```
CRAP = CC^2 * (1 - coverage)^3 + CC
```

- `CC` = cyclomatic complexity, computed from the TypeScript AST via the
  compiler API (`import ts from "typescript"`, `packages/core/src/parser.ts`;
  increments match ESLint's classic complexity rule: if/for/while/do/catch/
  ternary/case + `&&`/`||`/`??` short-circuits). Core carries its own
  `typescript: ^6.0.2` as a regular dependency (npm registry,
  `@barney-media/crap-typescript-core@0.5.2`), so it parses with its own TS 6
  and does not touch or conflict with the project's compiler — parse-only
  usage means Apace's `typescript@7.0.2` (installed, `node_modules/typescript`)
  is not a compatibility problem.
- `coverage` = **min(function statement coverage, branch coverage)**, derived
  from Istanbul counters — not from tsc. The required input is **Istanbul
  `coverage/coverage-final.json`** (the JSON reporter — *not* lcov). If the
  file is absent, the CLI auto-detects package manager + test runner, **runs
  the test suite itself with JSON coverage enabled** (300 s command timeout),
  then reads the result (README "Coverage Pipeline", steps 1–7).
- Default threshold `6.0`; exit code `2` when exceeded (`0` pass, `1` usage/
  execution failure). Reports: `toon` (agent-oriented default), `json`,
  `text`, `junit`, `none`; `--changed` mode analyzes git-changed files only.
  Skips test files, `dist/`, `coverage/`, `node_modules/`, and generated-code
  patterns by default.

The Vitest adapter (`packages/vitest/src/index.ts`, read in full) wraps the
Vitest config: sets `coverage.provider: "v8"`, `reporter: ["json", "text"]`,
`enabled: true`, appends a reporter that runs the analysis after the test run
(`coverageMode: "existing-only"`) and sets exit code 2 over threshold. Note
its only peerDependency is `vitest: ^4.0.0` (npm registry) — **it configures
the v8 coverage provider but does not ship it; Vitest requires
`@vitest/coverage-v8` to be installed separately** or the coverage run fails.

## Maintenance & health (primary: GitHub API + npm registry, fetched 2026-09-13)

| Signal | Value |
|---|---|
| Created | 2026-04-03 (api.github.com/repos/fabian-barney/crap-typescript) |
| Last push | 2026-09-13 (same API, `pushed_at`) — active today |
| Latest release | v0.5.2, 2026-09-05; prior: 0.5.1 (08-29), 0.5.0 (08-08), 0.4.2 (06-19), 0.4.1 (05-31) — steady ~monthly cadence, 11 npm versions |
| Stars / forks / open items | 17 / 1 / 2 (both open items are automated dependency-bump PRs #221, #222) |
| Maintainer | Single maintainer, Fabian Barney (Berlin). Classic bus-factor risk — the one real red flag, partially offset by supply-chain hygiene: npm provenance attestations + GitHub Actions OIDC trusted publishing (registry metadata) |
| Weekly downloads | core 3,591; vitest adapter 2,139; CLI 1,864 (api.npmjs.org/downloads/point/last-week/…) — real but small adoption |
| Node requirement | `>=22.13.0` (engines in all packages). Apace's local node is v22.22.3 — OK |
| Vitest compat | Adapter peer `vitest ^4.0.0`; Apace runs vitest 4.1.11 (`npm test` output) — OK |
| CHANGELOG | Keep-a-Changelog format, detailed per release (CHANGELOG.md in repo) |

Verdict on health: surprisingly good for a 5-month-old single-maintainer tool —
not a stale repo. The single-maintainer bus factor is the main long-term risk.

## Fit for Apace (local facts)

- **No coverage tooling today** — verified: no `@vitest/coverage-*` in
  `package.json` or `node_modules/@vitest/` (only expect/mocker/pretty-format/
  runner/snapshot/spy/utils); `vite.config.ts` has just
  `test: { environment: 'node' }`, no coverage block. So adopting
  crap-typescript means **two** new devDeps: the adapter **and**
  `@vitest/coverage-v8` (see adapter note above). No CI exists
  (no `.github/workflows`), so the cost is deps + a few config lines + ~1 s
  per test run (suite currently runs in 0.5 s wall time, 25 tests).
- **Size**: `src/` is 27 TS/TSX files, 2,779 LOC; `src/lib` (Stryker's mutate
  scope per `stryker.config.json`: `src/lib/**/*.ts` minus tests) is 12 files,
  ~810 LOC. Tests exist for only 2 of those 12 files (`session.test.ts` 82
  LOC, `units.test.ts` 100 LOC).
- **Stryker is already here**: `@stryker-mutator/core` + vitest-runner 10.x,
  `npm run mutation`, `coverageAnalysis: "perTest"`, reporters html/clear-text/
  progress/json (`stryker.config.json`).

### The decisive question: overlap with Stryker

Mutation score is a strictly stronger signal than CRAP. CRAP's coverage input
is "this statement/branch executed during some test" — it cannot tell an
assertion-free `render()` from a real behavioral check. Stryker mutates code
and checks the suite *fails*: it verifies assertions, not execution. Both take
complexity into account (Stryker: more mutants in complex code; CRAP: the CC
term). Every actionable CRAP finding — "complex and under-tested function" —
is already visible in the Stryker HTML report as a cluster of surviving
mutants, with better evidence.

Concretely, running CRAP on Apace today would report: `session.ts`/`units.ts`
functions with real per-function scores, and every other `src/lib` file at
CRAP = CC² + CC (coverage 0 under the default `coverage.all`). An untested
function with a single branch already scores 2²+2 = 6.0, i.e. the default
threshold gate fails instantly and stays red until tests are written. That is
the same finding Stryker already makes — "the untested files are untested" —
at lower fidelity, and it is a finding about tests, not about the tool.

The one credible niche — CRAP as a **cheap pre-filter** for which files to
mutate (run a ~1 s CRAP pass, point `stryker --mutate` at the worst files) —
presupposes a scale problem Apace does not have: 12 mutated files is minutes,
not hours, and Stryker has `--mutate` overrides and incremental runs for the
day it grows. A pre-filter layer for 12 files is a moving part with no
measurable payoff (and it would need wiring neither tool provides out of the
box — a script reading CRAP JSON and emitting a `--mutate` list).

Secondary factors, for honesty: the maintenance risk is real but modest
(single maintainer, but active, provenance-signed, small dependency surface:
core + typescript + fast-xml-parser + @toon-format/toon). The tool is
well-built — dogfooded ("`npm run crap-typescript-check` runs the repository
through its own CRAP threshold gate", README). This is a "right tool, wrong
codebase stage" skip, not a "bad tool" skip.

**Verdict: Skip.** The marginal signal over the already-installed Stryker is
approximately zero; the cost (2 devDeps, config surface, a second quality
metric to keep green) is small but nonzero; and the gate would be born red.
Revisit triggers: `src/lib` grows past ~50 files or `npm run mutation`
exceeds a tolerable wait — then CRAP-as-triage earns its keep.

## What installation would look like (kept for reversibility)

If the verdict ever flips, the minimal path is the Vitest adapter, not the
bare CLI (the adapter makes `npm test` self-contained — it produces the
coverage JSON and gates in the same run):

```bash
npm install --save-dev @barney-media/crap-typescript-vitest @vitest/coverage-v8
```

`vite.config.ts` becomes:

```ts
import { withCrapTypescriptVitest } from "@barney-media/crap-typescript-vitest"
import react from "@vitejs/plugin-react"

export default withCrapTypescriptVitest(
  {
    plugins: [react()],
    test: { environment: "node" },
  },
  // threshold must start high: 10 of 12 lib files are untested,
  // so the default 6.0 fails immediately. Lower it as tests land.
  { threshold: 30, paths: ["src/lib"] }
)
```

That single wrap replaces a manual setup of: enabling v8 coverage, forcing the
`json` reporter, and a separate `npx crap-typescript` invocation (the bare-CLI
alternative: `npm i -D @barney-media/crap-typescript @vitest/coverage-v8` +
`"crap": "crap-typescript --format text"` npm script; the CLI then runs the
tests itself for coverage). Exit code 2 on breach; `coverage/crap-typescript-junit.xml`
sidecar is written by default for any future CI test tab. Node must stay
>= 22.13. Total footprint: 2 devDeps + ~5 config lines.

## Sources

- Repo: https://github.com/fabian-barney/crap-typescript (README read in full via web-reader; structure, releases, issues via https://api.github.com/repos/fabian-barney/crap-typescript)
- Source files read raw: `packages/core/src/crapScore.ts`, `packages/core/src/parser.ts` (head), `packages/vitest/src/index.ts` (full), `CHANGELOG.md`
- npm registry: `@barney-media/crap-typescript-core` (0.2.0 + 0.5.2 metadata), `@barney-media/crap-typescript` (0.5.2, bin, engines), `@barney-media/crap-typescript-vitest` (0.5.2, peerDeps); downloads via https://api.npmjs.org/downloads/point/last-week/…
- Apace local: `package.json`, `stryker.config.json`, `vite.config.ts`, `node_modules/@vitest/` listing, `node_modules/typescript` (7.0.2), `node --version` (v22.22.3), `find src` counts (27 files / 2,779 LOC; src/lib 12 non-test files), `wc -l src/lib/*.test.ts`, `npm test` timing (0.5 s, 25 tests, vitest 4.1.11), absence of `.github/workflows`
- Context: original CRAP metric is Alberto Savoia's (complexity + coverage risk formula); this repo implements the cubic variant `CC²(1−cov)³ + CC` with per-function min(statement, branch) coverage — per its own README and `crapScore.ts`, not per secondary write-ups
