# Is shadcn-ui/lint a replacement or a supplement for Apace's lint stack (oxlint + tsgolint + react-doctor)?

Date: 2026-09-15
Question (from user): "shadcn-ui/lint 对 Apace 的 lint 栈（oxlint+tsgolint+react-doctor）是替代还是补充？" (researched against primary sources: the repo, its source files, the npm registry, the GitHub API, and the GitHub issue tracker)

## TL;DR

Evidence assembled, verdict pending. Factually: `@shadcn/lint` is a 6-rule ESLint/Oxlint **plugin** for policing Tailwind utility classes on design-system components — it has zero rule overlap with oxlint/tsgolint/react-doctor (which lint code correctness, types, state/effects, a11y), so it cannot replace anything in Apace's stack. Whether it can even *supplement* is the open question: all six rules presuppose Tailwind class strings in `className`, and Apace has no Tailwind. The tool is also 13 days old with a day-old v0.1.0 npm release.

## What shadcn-ui/lint actually is (primary sources)

**Not a fork of oxlint or eslint — a plugin that runs under both.** The repo (`github.com/shadcn-ui/lint`, created 2026-09-02, MIT, TypeScript) describes itself as "An agent-first linter for Tailwind design systems. Write design system rules that agents can verify." ([GitHub API](https://api.github.com/repos/shadcn-ui/lint), description field). The npm package `@shadcn/lint` is built on `@eslint/core` ^0.17 + `@typescript-eslint/parser` ^8.40 with `oxc-parser` ^0.148 in optionalDependencies and `eslint >=9.30` as an *optional* peer ([packages/lint/package.json](https://github.com/shadcn-ui/lint/blob/main/packages/lint/package.json)). It registers via `plugins` (ESLint) or `jsPlugins` (Oxlint ≥1.80, whose JS plugin API the README notes is "currently in alpha"). Per a maintainer-adjacent tracing in issue #1's comments, the parser chain tries `oxc-parser` first and only lazily falls back to `@typescript-eslint/parser` ([issue #1](https://github.com/shadcn-ui/lint/issues/1)).

**Six rules, all about Tailwind classes** ([README](https://github.com/shadcn-ui/lint/blob/main/README.md), [docs/rules.md](https://github.com/shadcn-ui/lint/blob/main/docs/rules.md), source in `packages/lint/src/rules/`):

| Rule | Catches |
|---|---|
| `no-restyle` | Restyling a design-system component via `className` (allow/deny lists + per-component regex "contracts" over categories: layout, spacing, color, typography, shape, effects, motion) |
| `no-raw-colors` | Palette classes like `bg-pink-500`, undeclared tokens, raw SVG colors |
| `no-arbitrary-values` | `p-[13px]`-style arbitrary values |
| `no-inline-styles` | Inline `style={{}}` and `<style>` elements |
| `no-unknown-classes` | Classes the project's own Tailwind cannot generate |
| `require-static-classes` | Unreadable class values like `` `bg-${color}` `` |

**The "agent-first" part is the actual thesis.** Errors coach coding agents with suggestions sourced from your components, variants, and theme — e.g. `"p-4" is not allowed on <Button>: <Button> owns its spacing. Use a size (sm, lg)…` — with configurable custom messages, placeholders (`{{component}}`, `{{sizes}}`, `{{file}}`), and a `note` setting appended to every error (README). The repo ships an eval harness (`packages/evals`): across 150+ task runs (Sonnet 5, Haiku 4.5, Opus 5, GPT 5.6 Terra/Sol), every model reached zero violations after one feedback round, and correction cost 10–48% less than rules-without-diagnostics in Claude control runs ([docs/evals.md](https://github.com/shadcn-ui/lint/blob/main/docs/evals.md)). Quickstart is literally a prompt: *"Read SETUP.md and set up @shadcn/lint in this project"* (README; [SETUP.md](https://github.com/shadcn-ui/lint/blob/main/SETUP.md) is written as instructions to the agent).

**Tailwind is load-bearing in the implementation.** `src/tailwind/oracle.ts` loads the *project's own* Tailwind design system via `__unstable__loadDesignSystem` in a worker thread to answer "does this class generate CSS" (`no-unknown-classes` therefore requires tailwindcss installed and resolvable from the project). Theme discovery (`src/project/theme.ts`, `themeFileFor`/`colorTokensFor`) reads Tailwind v4 theme CSS — `components.json` gives shadcn/ui projects automatic discovery; non-shadcn projects configure `settings.shadcn` (`ui` prefix, `componentImports` regexes, `mergeFunctions`, `variantFunctions`) (README "Settings").

**Maturity (GitHub API + npm registry, 2026-09-15):**

- Repo created 2026-09-02; entire visible history is **2 commits, both by shadcn on 2026-09-14** (squashed public drop). 1 contributor.
- 1,478 stars, 18 forks, 13 open issues — already 9 rule-behavior bug reports (e.g. #13 `no-unknown-classes` reports every base utility unknown in some setups; #7/#8/#10 `no-raw-colors` misreads Tailwind v4 namespaced/`--shadow-*`/`--text-*` theme keys; #6 a CSS-comment stripper eats the theme; #5 `no-restyle` misses descendant-selector restyles).
- npm `@shadcn/lint` v0.1.0 published **2026-09-14T11:49Z** (one day before this note), single version, **0 recorded downloads** (npm downloads API, last-week and last-month). No GitHub releases/tags; changesets-based.
- **TS7 friction, on exactly Apace's stack**: issue #1 reports that on Oxlint 1.82 + TypeScript 7.0.2, install succeeds but `@typescript-eslint/parser@8.70`'s peer range (`>=4.8.4 <6.1.0`) warns against TS 7; the reporter confirms all six rules still run, but "this report concerns the dependency compatibility warning; it does not establish full TypeScript 7 compatibility."
- Engine requirements: Node ≥20.19, ESLint ≥9.30 or Oxlint ≥1.80.
- It exports an experimental programmatic `project` API (`projectFor`, `themeFileFor`, `colorTokensFor`, `componentsFor`, variants) — "the shapes may change before 1.0" (`src/index.ts`).

## Facts that bear on Apace fit

1. **Zero overlap with the existing stack — by design.** oxlint 1.82 (906 rules), tsgolint (type-aware), and react-doctor (12 state/effect + 13 a11y rules) lint code correctness and accessibility. All six `@shadcn/lint` rules lint design-system *policy* on Tailwind class strings. Nothing in Apace's stack does what shadcn/lint does; nothing in shadcn/lint does what Apace's stack does. "Replacement" is off the table on the evidence.
2. **Every rule presupposes Tailwind.** Apace has no Tailwind, no `className` utility vocabulary — styling is one index.css with CSS custom properties and hand-written semantic classes. `no-unknown-classes` needs the project's Tailwind loaded (`oracle.ts`); `no-restyle`/`no-arbitrary-values`/`no-raw-colors` match Tailwind class groups and variants; `require-static-classes` targets class-string builders (`cn`/`cva` call sites). Apace would have to install Tailwind — a standing-doctrine violation — to make even one rule functional.
3. **Theme discovery wouldn't parse Apace's CSS.** `no-raw-colors` reads Tailwind v4 `@theme` keys (bugs #7/#8 show the expected syntax). Apace's tokens live in `html[data-thm][data-mode]` blocks as plain custom properties — no `@theme`, so no token discovery, so no "use a theme color from {{file}}" guidance.
4. **The only near-portable rule is `no-inline-styles`** (flags `style={{}}` and `<style>`); it is not Tailwind-dependent per its options table (recognition settings "do not apply to no-inline-styles"). But Apace barely uses inline styles — its drift risk is different (see next).
5. **Apace's actual observed drift is out of scope.** The drift this tool class exists to stop, in Apace's world, is things like `TopBar.tsx` hardcoding 12 hex values duplicating index.css tokens (recorded in `apace-for-ponytail.md`). No shadcn/lint rule flags a hardcoded hex in a TSX object map or a CSS file; `no-raw-colors` with `scanAllStrings` scans strings, but its theme source is Tailwind `@theme`.
6. **The agent-coaching pattern itself is well-evidenced** (150+ eval runs, one-round convergence, 10–48% cheaper corrections — docs/evals.md). Apace's context — solo dev + AI agents mutating a token-chassis design system — is precisely the threat model the evals measured. This is evidence about the *idea*, not the tool's fit.
7. **Integration mechanics would be frictionless if it applied**: Apace already runs oxlint ≥1.80, the plugin loads through the same `jsPlugins` API, and SETUP.md-driven agent install is designed for exactly Apace's workflow. The TS7 peer warning (issue #1) is cosmetic today (rules run on Oxlint + TS 7.0.2) but unresolved.
8. **Maturity is day-one**: v0.1.0, 0 downloads, 1 contributor, 13-day-old repo, 9 open bug reports against the rules themselves.

## Evidence FOR adopting (or borrowing)

- The problem it solves — agents restyling off-system — is Apace's problem too; Apace has a documented instance of exactly this drift class (TopBar hex map).
- Proven agent-loop economics: diagnostics-with-guidance beats rules-in-prompt on both convergence and cost (docs/evals.md, dated run ids).
- Drops into Apace's existing oxlint runtime with no new linter process; ESLint peer is optional; oxc-parser preferred.
- Contracts + custom messages + `note` is a clean way to encode DESIGN.md doctrine ("no second accent", "Tinted Paper") as machine-checked errors *in a Tailwind project*.
- The experimental `project` API exposes theme/component introspection that a future Apace-native checker could build on — though it is explicitly unstable pre-1.0.
- README states "shadcn/ui not required" — it is aimed at *any* Tailwind v4 design system, which lowers the conceptual bar: the pattern is not shadcn-specific.

## Evidence AGAINST adopting

- Apace is not a Tailwind project; five of six rules cannot match anything, and the sixth (`no-unknown-classes`) hard-requires the project's own tailwindcss. Adopting the linter means adopting Tailwind — contradicting the zero-styling-dependency doctrine and index.css token chassis.
- Theme/token discovery speaks Tailwind v4 `@theme`, not Apace's `html[data-thm][data-mode]` custom properties; the guidance engine would be blind to Apace's tokens.
- Apace's styling vocabulary is semantic classes in CSS, not utility classes in TSX; there is no `className` battleground for these rules to police.
- Day-one maturity: v0.1.0 published 2026-09-14, 0 downloads, 2 commits, 1 author, 9 open rule-behavior bugs; the TypeScript-7 peer warning is unresolved (issue #1) — on Apace's exact TS version.
- Apace already has a lint stack covering correctness/types/a11y; adding a plugin whose rules all no-op adds config surface and a transitive `@typescript-eslint/parser` for nothing.
- The drift Apace actually experiences (hex literals in TS maps, CSS-file overrides) is not covered by any rule even in Tailwind projects' terms.

## Sources

- Repo: https://github.com/shadcn-ui/lint (README.md, SETUP.md, docs/rules.md, docs/evals.md, packages/lint/package.json, src/index.ts, src/tailwind/oracle.ts, src/project/theme.ts, src/rules/*)
- GitHub API: repo metadata (created 2026-09-02, 1,478 stars, 2 commits, contributors), issues #1–#14
- npm registry: `@shadcn/lint` v0.1.0 (published 2026-09-14T11:49Z, deps/peerDeps) and downloads API (0 last-week/last-month)
- Local context: `specs/research/apace-for-ponytail.md` (TopBar drift instance, index.css token chassis, zero UI deps doctrine)

## 双向钢人论证与裁决（main session, 2026-09-15）

**正方钢人（接入的最强论证）**：它解决的问题在 Apace 真实存在——样式纪律。fallow 首跑就报了 css-token-drift 与 124 色值蔓延；本会话中 AI 代理（我）确实写过脱离系统的裸控件。"agent-first、报错即教学、修复源出自主题"的设计正中 Apace "单人 + AI 代理"的工作模式；`no-inline-styles`、`no-raw-colors` 的规则理念就是 DESIGN.md 的"无第二强调色、token 唯一"教条——目前没有任何工具在**写码时刻**执法它。

**反方钢人（不接的最强论证）**：执法对象不存在。六条规则全部预设 Tailwind class 字符串，五条按 Tailwind 类组匹配，`no-unknown-classes` 硬性要求项目可 resolve `tailwindcss`、主题发现读 v4 `@theme` 语法——Apace 零 Tailwind，`html[data-thm][data-mode]` 自定义属性块在其解析范围之外。为获得一个 lint 插件而引入 Tailwind 是尾巴摇狗。工具 13 天大（v0.1.0、0 下载、9 个开放 bug），且 issue #1 实证其与 Apace 的精确组合（Oxlint 1.82 + TS 7.0.2）存在 unmet-peer 冲突。它要填补的"样式纪律"位置已有两个更合身的在岗者：fallow CSS 分析（token drift/value sprawl/dead surface）与 impeccable 设计钩子（写后即审、含教学式修复建议——本仓库已三次拦截真实漂移）。三工具重叠且第三者不可用。

**裁决：不接入。** 结构性不适用压倒理念上的吸引力；问题空间已有双重覆盖。**可移植的遗产**：把"agent 可验证的设计规则"这个理念搬到 Apace 的真实范式上——一条 tokens-not-raw-values 的自定义检查（oxlint 自定义规则或 impeccable/fallow 检查），同样达成"代理写码时被教学"。**重开触发**：产品任何表面引入 Tailwind 之时（如营销页），届时 shadcn/lint 直接适用。
