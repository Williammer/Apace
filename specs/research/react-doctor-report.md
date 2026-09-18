# react-doctor 评估报告 — React 代码诊断工具引入决策

**日期**: 2026-09-13　|　**状态**: v2 修订（同日）：Apace 已引入 oxlint，主推「插件直挂自有 oxlint」形态；v1 的 CLI-only 结论被取代
**方法**: 全部结论基于一手来源（GitHub 仓库 main 分支源码与 API、npm registry API、react.doctor 官方 docs、oxlint 官方 docs/CHANGELOG、GitHub Issues/PR），每条关键论断附出处；调研当日版本号均已核实。评估对象：[millionco/react-doctor](https://github.com/millionco/react-doctor)。
**关联文件**: `stack-selection-report.md`（Apace 技术栈与质量工具现状）

---

## v2 修订（2026-09-13）：Apace 已引入 oxlint 后的重新评估

**触发条件变化**（Apace 本地核实，2026-09-13）：Apace 已建立 lint 栈，且是 **oxlint 而非 ESLint**——devDependencies：`oxlint ^1.82.0`、`oxlint-tsgolint ^7.0.2001`（TS7 类型感知配套）、`prettier ^3.9.6`、`husky ^9.1.7`；`.oxlintrc.json` 启用内置 `react`/`typescript`/`oxc` 插件、`react/rules-of-hooks: error`、`react/only-export-components: warn`、`options.typeAware: true`；脚本 `"lint": "oxlint"`、`"verify": "npm run lint && prettier --check . && npm test && npm run build"`。v1 的核心前提「Apace 完全没有 linter」失效，安装方式结论需重排。以下全部论断于 2026-09-13 对一手来源重新核实。

### v2.1 核心发现：把 `oxlint-plugin-react-doctor` 直挂进 Apace 自己的 oxlint，是官方文档化的一等路径，不是 hack

- react.doctor 官方文档有专页 [ESLint and oxlint plugins](https://react.doctor/docs/configuration/eslint-and-oxlint-plugins)（副题 "Run React Doctor rules inside existing lint tools"），oxlint 节给出的就是 `jsPlugins` 配置：

```jsonc
{
  "jsPlugins": [
    { "name": "react-doctor", "specifier": "oxlint-plugin-react-doctor" },
  ],
  "rules": {
    "react-doctor/no-fetch-in-effect": "warn",
    "react-doctor/no-derived-state": "warn",
  },
}
```

- 包 README 同样以此为主用法：`npm install --save-dev oxlint oxlint-plugin-react-doctor`（来源：[packages/oxlint-plugin-react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/oxlint-plugin-react-doctor/README.md)）。
- 底层机制是 **oxlint 官方的 JS 插件机制**（[oxlint 官方文档 · JS Plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins)）：插件 API 兼容 ESLint v9+；`jsPlugins` 数组元素为 import specifier 字符串或 `{ "name": 别名, "specifier": 包名 }` 对象——别名机制的官方存在理由之一即「插件名与 oxlint 原生插件重名（e.g. jsdoc, react）」。**正确写法既不是**塞进 `plugins` 数组（那是内置插件专用键，会整体覆盖默认插件集），**也不是** `external:` 前缀或 `externalPlugins` 键（均不存在）。
- 版本时间线（来源：[oxlint 官方 CHANGELOG](https://github.com/oxc-project/oxc/blob/main/npm/oxlint/CHANGELOG.md)）：`jsPlugins` 配置键自 **1.19.0**（#14133，2025-09-29）定名；**LSP（编辑器）支持 JS 插件自 1.44.0**（#18834，2026-02-10）；JS 插件整体升至 **alpha** 状态于 1.55.0（#20281，2026-03-12）。Apace 的 `^1.82.0`（= npm latest，[registry](https://registry.npmjs.org/oxlint) 核实）远高于全部门槛。
- 编辑器链路成立：oxlint 文档 API Support 节明列 "Language server (IDE) support + suggestions"（来源：[JS Plugins 页](https://oxc.rs/docs/guide/usage/linter/js-plugins)）。

### v2.2 版本兼容性（v1 问题 2 复核）

- `oxlint-plugin-react-doctor` latest 仍为 **0.9.14**（[registry](https://registry.npmjs.org/oxlint-plugin-react-doctor)），**peerDependencies 为 null——不声明任何 oxlint 版本区间**；engines 仅 node `^20.19.0 || >=22.13.0`；依赖全是 ESLint API 侧库（`eslint-scope ^9.1.2`、`eslint-visitor-keys ^5.0.1`、`oxc-parser ^0.148.0`、`lightningcss`、`@typescript-eslint/types`）。
- 官方安装命令将 oxlint 与插件并排安装且不带版本约束（README）——意为「配当前 oxlint 使用」；1.82.0 无已知不兼容。
- CLI `react-doctor@0.9.14` 仍钉 `oxlint >=1.81.0 <1.82.0`（[registry](https://registry.npmjs.org/react-doctor)）——该钉版只约束 CLI 自带的运行时，与插件路径无关（插件跑在 Apace 自己的 1.82.0 里）。
- issue 面：react-doctor 仓库搜 "oxlint 1.82" **零命中**（[GitHub issues 搜索](https://api.github.com/search/issues?q=repo:millionco/react-doctor+%22oxlint+1.82%22)）；oxc 仓库 `jsPlugins` 相关开放 issue 见 v2.6 风险表，均非阻断。

### v2.3 与 Apace 现有 `.oxlintrc.json` 的相互作用（v1 问题 3）

- **并存无冲突**：`jsPlugins` 是独立配置键，与内置 `plugins: ["react","typescript","oxc"]` 各管各的（官方示例即两者同现，来源：[JS Plugins 页](https://oxc.rs/docs/guide/usage/linter/js-plugins)、[react.doctor 专页](https://react.doctor/docs/configuration/eslint-and-oxlint-plugins)）。
- **重名规则需手动避让**：react-doctor 已把 oxlint 内置 react/jsx-a11y 约 100 条规则移植为自己的 `react-doctor/*` 命名空间，含 `react-doctor/rules-of-hooks`、`react-doctor/exhaustive-deps`、`react-doctor/only-export-components`（README "Ported OXC react + jsx-a11y rules" 节；三条规则页均存在，[sitemap](https://react.doctor/sitemap.xml) 核实）。Apace 已启用**内置** `react/rules-of-hooks` / `react/only-export-components`——保留内置版（Rust 原生、更快），**不要**再开 react-doctor 的同名移植版，否则同一问题双份诊断。
- **`typeAware: true` + oxlint-tsgolint 不受影响**：oxlint 文档明确 JS 插件「不支持依赖 TS 类型感知的规则」（[JS Plugins 页](https://oxc.rs/docs/guide/usage/linter/js-plugins) API Support 节 "Not supported yet"）——react-doctor 规则全部是 AST 级，不落入该限制；未发现 jsPlugins 与 `options.typeAware` 冲突的文档或 issue。
- **oxlint 形态没有 preset**：两处官方文档的用法都是在 `rules` 里逐条启用；oxlint 不消费 JS 插件的 ESLint 式 `configs`，且 `extends` 不会继承 jsPlugins 规则（[oxc #17320](https://github.com/oxc-project/oxc/issues/17320)）。包导出的 `RECOMMENDED_RULES` 等集合（[src/index.ts](https://github.com/millionco/react-doctor/blob/main/packages/oxlint-plugin-react-doctor/src/index.ts)）是给引擎集成的编程接口，不是 `.oxlintrc.json` 可用项。
- **能力边界**（README "Choose a runner for each diagnostic" 对照表）：standalone oxlint 只跑**单文件 visitor 规则**；项目级规则（`circular-dependency`、`unused-dependency`）、`deslop/*`、`socket/*`、`security-scan` 桶**只能**跑 React Doctor CLI。

### v2.4 四形态重排（v1 问题 4）

| 排名 | 形态 | v2 定位 |
|---|---|---|
| 1 | **(a) `oxlint-plugin-react-doctor` 直挂 Apace 的 oxlint** | **主路径（本次新增）**。规则自动进 `npm run lint` → `npm run verify` → husky 钩子 → 编辑器（oxlint LSP 自 1.44.0 支持 JS 插件）。代价：一个 devDependency + alpha 机制的常规风险 |
| 2 | (b) CLI `npx react-doctor@latest` | **互补而非冗余，降为按需审计**。独占项目级规则 + 评分/JSON 报告（见 v2.3 边界表）；且「CLI 默认接纳已有的 JSON ESLint/oxlint 配置」（react.doctor 专页 "CLI adoption" 节原话）——两形态共享同一份规则配置，不双头维护 |
| 3 | (d) `npx react-doctor install` agent skill | 不变，仍然推荐（正交能力） |
| 4 | (c) `eslint-plugin-react-doctor` | **严格劣势，正式出局**。Apace 已标准化 oxlint；引入 ESLint 变成「为同一规则集维护第二套 lint 基础设施」。v1 §5、§7 中相关暂缓条目作废 |

同时跑 (a)+(b) **不冗余**：(a) 管每次 lint 的单文件规则，(b) 管周期性全项目扫描（依赖图、供应链、评分）；建议 (b) 降频为周度或大改后手动跑。

### v2.5 推荐安装步骤（v1 问题 5，取代 §7 的 v1 步骤为主路径）

```bash
# 0. 前置：node ^20.19.0 || >=22.13.0（插件 engines，与 CLI 相同）
node -v

# 1. 安装（devDependency 是必须的——jsPlugins 按包名从 node_modules 解析，无法零安装）
npm install --save-dev oxlint-plugin-react-doctor
```

`.oxlintrc.json` 在现有内容上**追加** `jsPlugins` 键与规则（`plugins`/`env`/`options` 原样保留）：

```jsonc
{
  "plugins": ["react", "typescript", "oxc"],
  "env": { "browser": true },
  "jsPlugins": [
    { "name": "react-doctor", "specifier": "oxlint-plugin-react-doctor" }
  ],
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": "warn",
    // react-doctor 起步集：effect 卫生（RSVP 时序敏感 UI 的核心风险面）
    "react-doctor/no-fetch-in-effect": "warn",
    "react-doctor/no-derived-state": "warn",
    "react-doctor/no-derived-state-effect": "warn",
    "react-doctor/no-initialize-state": "warn",
    "react-doctor/no-chain-state-updates": "warn",
    "react-doctor/no-event-handler": "warn",
    "react-doctor/no-adjust-state-on-prop-change": "warn",
    "react-doctor/no-reset-all-state-on-prop-change": "warn",
    "react-doctor/no-pass-live-state-to-parent": "warn",
    "react-doctor/no-pass-data-to-parent": "warn",
    "react-doctor/effect-needs-cleanup": "warn"
  },
  "options": { "typeAware": true }
}
```

起步集依据：官方示例规则 `no-fetch-in-effect`/`no-derived-state` + README "You Might Not Need an Effect" 八条家族表 + `effect-needs-cleanup`；全部规则 ID 已在 [react.doctor sitemap](https://react.doctor/sitemap.xml) 逐条核实存在（实测 791 个 `react-doctor/*` 规则页，全量清单见 [react.doctor/docs/rules](https://react.doctor/docs/rules)）。

```bash
# 2. 实证规则在跑（防 v2.6 的 #25203 式静默失效；npm 包路径不受该 issue 影响，但要验证）
npm run lint
#    冒烟法：临时写一个 mount-only effect 初始化 state 的组件，确认报 react-doctor/no-initialize-state 后删除

# 3. verify 与 husky 钩子零接线自动继承（lint 已在 verify 链内）
npm run verify

# 4. CLI 全项目审计降为按需（可选脚本化，仍走 npx 零安装）
npm pkg set scripts.doctor="react-doctor"
```

### v2.6 v2 新增风险（并入 §8 通读）

| 风险 | 等级 | 缓解 |
|---|---|---|
| jsPlugins 机制处于 **alpha**（oxlint 官方口径，1.55.0 升 alpha） | 中 | 插件版本随 changesets 同版本锁定；alpha 期 API 可能微调，升级 oxlint 前跑一次 `npm run verify` 回归 |
| standalone oxlint 二进制会**静默忽略** jsPlugins 且对违规代码报成功（[oxc #25203](https://github.com/oxc-project/oxc/issues/25203)，open） | 低 | Apace 走 npm 包路径不受影响；勿改用独立二进制分发；装完后按 v2.5 步骤 2 冒烟验证 |
| JS 插件慢于原生规则，社区在要缓存（[oxc #21672](https://github.com/oxc-project/oxc/issues/21672)，open） | 低 | Apace 体量小、起步集 12 条；感知明显时再裁剪 |
| `extends` 不继承 jsPlugins 规则（[#17320](https://github.com/oxc-project/oxc/issues/17320)）、`--print-config` 不显示其规则（[#22117](https://github.com/oxc-project/oxc/issues/22117)）、CLI `-D` 不覆盖其 severity（[#22730](https://github.com/oxc-project/oxc/issues/22730)） | 低 | Apace 不用 `extends`；调试时知晓即可 |
| 与内置 react 插件重名规则双开导致重复诊断 | 低 | hooks/导出类规则只保留内置 `react/*`，不开 `react-doctor/*` 同名移植版（v2.3） |

---

## 0. 结论先行

> **【v2 注 2026-09-13】以下 v1 结论的前提「Apace 无 linter」已失效（Apace 现为 oxlint ^1.82.0 栈）。新结论见上方 §v2.4：主路径改为 `oxlint-plugin-react-doctor` 直挂自有 oxlint（官方支持），CLI 降为互补的按需全项目审计，ESLint 形态出局。】

**建议：现在引入，但只以 CLI 形态（`npx react-doctor`），不引入它的 ESLint 插件形态。**

**建议：现在引入，但只以 CLI 形态（`npx react-doctor`），不引入它的 ESLint 插件形态。**

三条理由：

1. **零依赖成本拿到 React 语义 lint 这个 Apace 完全缺失的维度**。Apace 目前只有 `tsc --noEmit`（类型）、Vitest（行为）、Stryker（变异）——三者都不查 React 反模式（effect 滥用、stale closure、a11y、bundle 体积）。react-doctor CLI 自带 oxlint 运行时（`react-doctor@0.9.14` 依赖 `oxlint >=1.81.0 <1.82.0`），**不需要安装 ESLint**（来源：[npm registry react-doctor](https://registry.npmjs.org/react-doctor)）。
2. **项目活跃度极高且与 Apace 栈吻合**：14,835 stars，仓库创建于 2026-02-13、调研当日（2026-09-13）仍在推送；明确支持 Vite；规则引擎对 React 19 有专门感知（issues #1356、#1379，见 §3）；官方口号 "Your agent writes bad React. This catches it" 直接命中 Apace "单人开发者 + AI 编码代理" 的协作模式（来源：[GitHub API](https://api.github.com/repos/millionco/react-doctor)、[packages/react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/README.md)）。
3. **ESLint 插件形态性价比为负**：插件只支持 flat config（ESLint v9+），而 Apace 没有任何 ESLint——为拿到与 CLI **完全相同的规则集**而先引入整套 ESLint 基础设施，方向反了（规则集同源声明见 [eslint-plugin README](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/README.md)："The underlying rules ship in oxlint-plugin-react-doctor... install whichever fits your workflow"）。

**不建议的部分**：`eslint-plugin-react-doctor` 暂缓（见 §7"暂缓项"）；CI 门禁（`ci install`）等 Apace 有稳定 PR 节奏再说。

---

## Addendum 2026-09-13: adopted as oxlint plugin (supersedes CLI-form recommendation above)

Adopted form: `oxlint-plugin-react-doctor@0.9.14` as a devDependency, wired into `.oxlintrc.json` via `jsPlugins` with 12 react-doctor rules at "warn". This is strictly better than the CLI form this report recommended: same rule set, but it runs inside the existing `npm run lint` → `verify` → pre-commit gate with no separate runtime or ESLint. Verified post-install: `npm run lint` exits 0 with one live finding (`src/routes/Train.tsx:457` `no-reset-all-state-on-prop-change` — stale-state flash on prop change, in the timing-critical trainer screen); the plugin declares no peerDependencies, so the oxlint 1.82.0 / `<1.82` concern in §0.3 was a CLI-bundling detail only. Note "warn" rules never fail the gate — promote triaged rules to "error" when the warning count stabilizes.

---

## 1. react-doctor 是什么

**不是单一工具，是一个 monorepo，五种分发形态**（来源：[仓库结构](https://github.com/millionco/react-doctor) + 各包 package.json）：

| 形态 | 包名 | 作用 | Apace 是否适用 |
|---|---|---|---|
| 诊断 CLI | `react-doctor` | 全库扫描打分、JSON 报告；**自带 oxlint，不依赖 ESLint** | ✅ 推荐形态 |
| ESLint 插件 | `eslint-plugin-react-doctor` | 把规则包成 ESLint flat config（v9+） | ❌ 暂缓（要先装 ESLint） |
| 规则本体 | `oxlint-plugin-react-doctor` | 所有规则的实现，是上面两个的传递依赖 | ✅ **【v2 注】升为主推荐形态：直挂 Apace 自己的 oxlint（见 §v2）** |
| Agent skill | `npx react-doctor install` | 给 Claude Code/Cursor/Codex 装"学习规则、防再犯"的技能文件 | ✅ 契合 AI 代理工作流 |
| CI 门禁 | `npx react-doctor ci install` | GitHub Action，PR 只报新增问题 | ⏸ 暂缓 |
| 运行时追踪 | `npx react-doctor scan <url>` | 录 Chrome DevTools trace + React 渲染分析，输出性能摘要 | ✅ 对 RSVP 时序调优有潜在价值 |

另有官方 docs 站 [react.doctor](https://react.doctor/docs/rules)。

**规则覆盖面（从源码目录核实，非营销文案）**：规则按类目组织在 `packages/oxlint-plugin-react-doctor/src/plugin/rules/` 下，git tree 实测类目包括（括号为该类目规则文件数，含少量辅助文件）：a11y(77)、architecture(22)、bundle-size(7)、correctness(107)、design(144)、js-performance(21)、nextjs(25)、performance(37)、react-builtins(86)、react-native(47)、security(7)、security-scan(74)、state-and-effects(126)、tanstack-query(10)、tanstack-start(18)、r3f(293)、zod/valtio/jotai/mobx/webgl/view-transitions 等（来源：[git tree API](https://api.github.com/repos/millionco/react-doctor/git/trees/main?recursive=1)）。官方 docs 口径：**"802 active rules and 6 retired compatibility entries"**，且 **design 类默认禁用**（来源：[react.doctor/docs/rules](https://react.doctor/docs/rules)，页面 schema.org 元数据 dated 2026-08-12）。README 自述六大主题：state and effects、performance、architecture、security、accessibility、maintainability/bundle-size，并声明已移植 oxc-project/oxc 的 React + jsx-a11y 约 100 条规则（来源：[packages/react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/README.md)、[eslint-plugin README](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/README.md)）。

**框架支持**：README 原话 "Works across React frameworks and React-enabled sites - Next.js, Vite, Astro, TanStack, React Native, Expo"（来源同上）。Apace 是 Vite SPA——落在官方支持清单内；注意 ESLint 插件的预设里没有 vite 专用集（Vite 项目用框架无关的 `recommended` 即可），tanstack-start/tanstack-query 预设与 Apace 无关（Apace 只用 @tanstack/react-router，不是 Start 也不是 Query，来源：Apace `package.json`）。

**技术路线**：解析用自己的 oxc-parser（Rust），lint 跑在捆绑的 oxlint 上，不调用宿主项目的 tsc（来源：[npm react-doctor 0.9.14 依赖表](https://registry.npmjs.org/react-doctor)）。

---

## 2. 分发、版本与安装方式

三个包同版本号发布（changesets 单仓联动），npm registry 核实（2026-09-13）：

| 包 | latest | 首发至今 | 周下载 | engines |
|---|---|---|---|---|
| `react-doctor`（CLI） | 0.9.14（2026-09-12） | 2026-02-13 起 ~100 个稳定版 | 1,206,169 | node `^20.19.0 \|\| >=22.13.0` |
| `eslint-plugin-react-doctor` | 0.9.14 | — | 24,057 | 同上 |
| `oxlint-plugin-react-doctor` | 0.9.14（首发 2026-05-18，62 个稳定版） | — | 1,293,659 | 同上 |

来源：[registry.npmjs.org/react-doctor](https://registry.npmjs.org/react-doctor)、[/eslint-plugin-react-doctor](https://registry.npmjs.org/eslint-plugin-react-doctor)、[/oxlint-plugin-react-doctor](https://registry.npmjs.org/oxlint-plugin-react-doctor)、[api.npmjs.org 下载量](https://api.npmjs.org/downloads/point/last-week/react-doctor)。

**官方安装方式**（README 原文命令）：

```bash
npx react-doctor@latest              # 1. 快速审计（可传文件：npx react-doctor@latest src/a.tsx）
npx react-doctor@latest install      # 2. 给编码代理（Claude Code 等）装 skill
npx react-doctor@latest ci install   # 3. CI 集成（GitHub Action）
npx react-doctor@latest scan http://localhost:3000   # 4. 运行时性能追踪
```

规则配置文件为 `doctor.config.ts`（来源：[packages/react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/README.md)）。ESLint 形态则是 `npm install --save-dev eslint-plugin-react-doctor` + flat config `reactDoctor.configs.recommended`（来源：[eslint-plugin README](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/README.md)）。

**稳定性判断**：pre-1.0（0.9.x），发布节奏约每周 1–3 个稳定版、持续到调研前一天；周下载 120 万说明 CLI 路径已是主流用法（ESLint 插件仅 2.4 万，约 1/50）。

---

## 3. React 19 兼容性

**结论：兼容，且有 React 19 专属感知。**

- 三个包**均无 react peerDependency**（registry 中 peerDeps 为 null/仅可选 react-hooks 相关插件）——规则是 AST 级静态分析，不链接 React 运行时（来源：npm registry 各包 latest 版本数据）。
- 仓库有已合并的 React 19 定向工作：#1356 "flag React 19-only ref cleanups on React 18"（React 19 的 ref cleanup 语法在 18 下的兼容告警）、#1379 "detect imported React 19 context values"（均为 closed/merged）（来源：[GitHub issues 搜索 "react 19"](https://api.github.com/search/issues?q=repo:millionco/react-doctor+%22react+19%22)，共 157 条命中）。
- CLI 的 devDependencies 用 `eslint-plugin-react-hooks ^7.1.1`（React Compiler 时代的 hooks 规则版本），运行时扫描依赖 bippy（React 19 internals 读取库）（来源：[npm react-doctor deps](https://registry.npmjs.org/react-doctor)）。
- 未发现任何 "不支持 React 19" 的开放 issue。

**TypeScript 7（Apace 用 `~7.0.2`）注意点**：CLI 捆绑自己的 `typescript >=5.0.4 <6` 作为依赖（非 peer），解析走 oxc-parser，不依赖宿主 tsc——TS 7 不构成硬阻断；issues 中搜 "tsgo" 零命中、"typescript 7" 无真实兼容报告（来源：[GitHub issues 搜索](https://api.github.com/search/issues?q=repo:millionco/react-doctor+tsgo)）。这是本报告唯一未经他人验证的组合（TS7 太新），首次运行时留意即可。

---

## 4. 成熟度信号

| 维度 | 核实结果 | 出处 |
|---|---|---|
| stars / forks | 14,835 / 479 | [GitHub API](https://api.github.com/repos/millionco/react-doctor) |
| 仓库年龄 | 创建 2026-02-13（7 个月） | 同上 |
| 最后推送 | 2026-09-13T10:25Z（调研当日） | 同上 |
| 开放 issues（含 PR） | 103（高流量修复流水，非积压） | 同上 |
| 发版节奏 | CLI 自 2026-02-13 起 ~100 稳定版；0.9.14 于 2026-09-12 发布 | [npm registry time 字段](https://registry.npmjs.org/react-doctor) |
| 误报响应 | 误报 issue 当日修复：#1784/#1785/#1786 于 09-10 提出，修复 PR #1787–#1792 同日合并；且 #1802 主动"退役 33 条低价值规则、26 条转 opt-in"降噪 | [issues 列表](https://api.github.com/repos/millionco/react-doctor/issues?state=open&per_page=20&sort=created&direction=desc)、[CHANGELOG 0.9.14](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/CHANGELOG.md) |
| 维护者 | Aiden Bai（Million.js 作者）+ Million Software, Inc.；changelog 主要贡献者 aidenybai、skoshx | 各包 package.json author 字段、[CHANGELOG](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/CHANGELOG.md) |
| 母项目活跃度 | Million.js 编译器本体（aidenybai/million，17,669 stars）最后推送 2026-05-20——编译器较静默，react-doctor 是当前旗舰 | [GitHub API million](https://api.github.com/repos/aidenybai/million) |
| License | **Modified MIT**：仅两处收紧——(1) 禁止用本软件训练/微调/评估 ML 模型；(2) 禁止将其作为付费 hosted/managed 服务转售。内部开发工具用途不受影响。GitHub API 因此报 NOASSERTION | [LICENSE 全文](https://raw.githubusercontent.com/millionco/react-doctor/main/LICENSE) |
| 遥测 | 默认开启：上报崩溃、命令上下文、项目形态（框架/React 版本/规模，无文件内容）、触发的规则名计数到 Sentry；`--no-telemetry` 关闭 | [README Telemetry 节](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/README.md) |

**误报面**：全库 "false positive" 搜索命中 760 条（含修复 PR）。年轻工具、规则面极大（802 条），误报率不可忽视——但推荐预设（`recommended`）只开框架无关的安全基线子集，且维护方在持续降噪（#1802）。对 Apace 这种体量（src/ 中小规模），首次全量审计的结果需要人工过一遍再定规则取舍，这一点已计入 §8 风险。

**无 deal-breaker**：未发现配置损坏、扫描崩溃类开放 issue；最近的修复流水反而是工程健康度好的证据。

---

## 5. ESLint 版本要求（插件形态）

- **只支持 flat config（ESLint v9+）**：README 原话 "Flat config (ESLint v9+)"，源码中只导出 `EslintFlatConfig` 结构、无 legacy `.eslintrc` 导出（来源：[eslint-plugin README](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/README.md)、[src/index.ts](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/src/index.ts)）。
- **未声明 eslint peerDependency**（published 0.9.14 的 peerDeps 为空）——装上就能用，但没有版本保证区间，属打包瑕疵（来源：[npm registry](https://registry.npmjs.org/eslint-plugin-react-doctor)）。
- 可选 peer：`eslint-plugin-react-hooks ^6||^7`、`eslint-plugin-react-you-might-not-need-an-effect ^0.10`（CLI 包里声明为 optional，来源：[react-doctor package.json](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/package.json)——注意该文件在 main 上为 0.9.14 时代，registry 为准）。
- 若启用 React Compiler，ESLint 用户需手动声明 `settings["react-doctor"].capabilities: ["react-compiler"]`（CLI 自动探测，含 `@vitejs/plugin-react` 的 `compiler` 选项，见 0.9.14 changelog #1777）（来源：[eslint-plugin README](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/README.md)、[CHANGELOG](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/CHANGELOG.md)）。

**对 Apace 的含义**：Apace 的 devDependencies 无任何 ESLint（已从 `package.json` 核实）。走插件形态 = 新增 ESLint 9 + flat config + 编辑器集成 + 该插件，而规则集与 CLI 完全同源。**在 Apace 引入 ESLint 的正确动机应当是"想要通用 JS/TS lint"，而不是"想要 react-doctor 的规则"**——后者 CLI 零成本可得。

---

## 6. 与 Apace 现有质量工具的重叠分析

| 现有工具 | 检查维度 | 与 react-doctor 重叠？ |
|---|---|---|
| `tsc --noEmit`（build 内） | 类型错误 | 几乎为零：tsc 查类型，react-doctor 查语义反模式（effect 依赖、渲染路径、a11y、bundle）——它用自己的 oxc-parser，不产类型诊断 |
| Vitest 4 单测 | 运行时行为正确性 | 零重叠：静态 vs 动态 |
| Stryker 10（vitest-runner） | 测试有效性（变异分） | 零重叠：Stryker 评估"测试能不能抓住坏代码"，react-doctor 评估"代码本身是不是坏 React" |
| （无 linter） | — | **react-doctor 恰好补上这一维**，且是 React 专精，不是通用 lint |

对 Apace 的针对性价值：

- **时序敏感 UI**（RSVP 每词 50–200ms 刷新）——`state-and-effects`（126 个规则文件）与 `js-performance`（21）类目正是"渲染路径上多余 effect / 不必要重渲染"的检查面（类目来源：[git tree](https://api.github.com/repos/millionco/react-doctor/git/trees/main?recursive=1)）。
- **AI 代理写码**——工具定位即为此（"Your agent writes bad React. This catches it"），`install` 子命令直接给 Claude Code 装规则学习 skill（来源：[README](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/README.md)）。
- **PDF.js/Dexie 客户端重活**——bundle-size 与 architecture 类目可查出意外的依赖膨胀。

不重叠、不重复、不冲突——这是"install now"而非"install later"的核心依据。

---

## 7. 推荐的安装步骤（适配 Apace 实际栈）

> **【v2 注 2026-09-13】本节 v1 步骤降级为「辅助路径」：主路径改为安装 `oxlint-plugin-react-doctor` 直挂 oxlint（步骤见 §v2.5，官方文档 [react.doctor ESLint and oxlint plugins](https://react.doctor/docs/configuration/eslint-and-oxlint-plugins)）。下列 CLI 步骤仍然有效，但定位变为「按需全项目审计 + agent skill 安装」，不再是唯一引入方式。**

### ~~现在做（CLI 形态，零依赖变更）~~【v2 注：改为按需执行；不再承担"唯一引入方式"】

```bash
# 0. 前置检查：node 需要 ^20.19.0 || >=22.13.0（react-doctor 0.9.14 engines）
node -v

# 1. 全库审计（不改 package.json，不改任何配置）
npx react-doctor@latest

#    如需关闭 Sentry 遥测（Apace 可选，见 §8）
npx react-doctor@latest --no-telemetry

# 2. 给 Claude Code 装 agent skill（Apace 是"单人 + AI 代理"工作流，建议装）
npx react-doctor@latest install

# 3. （可选，对 RSVP 时序调优有价值）运行时性能追踪
#    起本地 dev 后：npx react-doctor@latest scan http://localhost:5173
```

首次审计后按结果决定是否需要 `doctor.config.ts` 调整规则severity（配置文档：[react.doctor/docs/configuration/config-files](https://react.doctor/docs/configuration/config-files)）。建议把 `npx react-doctor@latest` 加进 package.json scripts（如 `"doctor": "react-doctor"`），保持零安装使用。

### 暂缓项与触发条件

| 暂缓项 | 何时重开 |
|---|---|
| `eslint-plugin-react-doctor`（连带引入 ESLint 9） | **【v2 注 2026-09-13】作废**：通用 JS/TS lint 已由 oxlint 承担（`oxlint ^1.82.0` + `oxlint-tsgolint`），react-doctor 规则也已可直挂 oxlint，此触发条件永远不会到来。~~当 Apace 想要通用 JS/TS lint 时引入 ESLint 9 + 本插件~~ |
| `ci install`（GitHub Action PR 门禁） | 有了稳定 PR/协作者节奏之后；单人直推 main 时收益低 |
| `scan` 运行时追踪常态化 | WKWebView 高 WPM 卡顿调优时（对应 stack-selection-report §5.4 逃生舱的预防性检查） |

---

## 8. 风险与注意事项

| 风险 | 等级 | 缓解 |
|---|---|---|
| pre-1.0（0.9.x），规则集与 CLI 行为仍在快速演进（0.9.14 单版即退役 33 条规则） | 低 | CLI 形态按需 `npx`，不锁死在 package.json；升级由 npx@latest 自然获得 |
| 误报率（802 条规则面，"false positive" 命中 760 条 issue/PR） | 中 | 只采信 `recommended` 基线的输出；首次审计结果人工过滤；维护方修复极快（当日闭环） |
| Modified MIT 的 AI 训练限制条款 | 无影响（对 Apace） | 条款只限"用本软件训练 ML 模型"与"转售为托管服务"；Apace 用它写代码，属正常使用。注意：**不要把 react-doctor 源码本身喂给训练管道** |
| 默认遥测（Sentry：命令、框架/React 版本、触发的规则名计数，无代码内容） | 低 | `--no-telemetry` 一键关闭；介意则每次带该 flag |
| Node 版本门槛 `^20.19.0 \|\| >=22.13.0` | 待核 | 运行前 `node -v` 检查 |
| TS 7（tsgo 时代）+ react-doctor 组合无人验证过 | 低 | 解析走 oxc-parser 不依赖宿主 tsc；首跑看退出码即可 |
| zread/GitHub 旧分支陷阱（本调研发现 `master` 分支停留在 0.2.1，默认分支是 `main`） | — | 引用本仓库资料一律以 main 分支 / npm registry 为准 |

---

## 附录：来源索引

**v2 新增（2026-09-13）**：[react.doctor/docs/configuration/eslint-and-oxlint-plugins](https://react.doctor/docs/configuration/eslint-and-oxlint-plugins)（oxlint 集成官方专页） · [packages/oxlint-plugin-react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/oxlint-plugin-react-doctor/README.md)（直挂用法 + 能力边界表 + YMWNNE 家族） · [packages/oxlint-plugin-react-doctor/src/index.ts](https://github.com/millionco/react-doctor/blob/main/packages/oxlint-plugin-react-doctor/src/index.ts) · [packages/oxlint-plugin-react-doctor/src/plugin/rule-registry.ts](https://github.com/millionco/react-doctor/blob/main/packages/oxlint-plugin-react-doctor/src/plugin/rule-registry.ts) · oxlint 官方：[JS Plugins 文档](https://oxc.rs/docs/guide/usage/linter/js-plugins)、[Built-in Plugins 文档](https://oxc.rs/docs/guide/usage/linter/plugins)、[Config 文档](https://oxc.rs/docs/guide/usage/linter/config)、[oxlint CHANGELOG](https://github.com/oxc-project/oxc/blob/main/npm/oxlint/CHANGELOG.md)（jsPlugins 版本时间线） · oxc issues：[#25203](https://github.com/oxc-project/oxc/issues/25203)、[#21672](https://github.com/oxc-project/oxc/issues/21672)、[#17320](https://github.com/oxc-project/oxc/issues/17320)、[#22117](https://github.com/oxc-project/oxc/issues/22117)、[#22730](https://github.com/oxc-project/oxc/issues/22730) · [react.doctor sitemap](https://react.doctor/sitemap.xml)（791 个 react-doctor/* 规则页，规则 ID 逐一核实） · [npm registry oxlint](https://registry.npmjs.org/oxlint)（latest 1.82.0）

**GitHub 仓库（main 分支）**：github.com/millionco/react-doctor（[packages/react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/README.md) · [packages/eslint-plugin-react-doctor/README.md](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/README.md) · [packages/eslint-plugin-react-doctor/src/index.ts](https://github.com/millionco/react-doctor/blob/main/packages/eslint-plugin-react-doctor/src/index.ts) · [packages/react-doctor/CHANGELOG.md](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/CHANGELOG.md) · [LICENSE](https://github.com/millionco/react-doctor/blob/main/packages/react-doctor/blob/main/LICENSE) · [git tree 规则目录](https://api.github.com/repos/millionco/react-doctor/git/trees/main?recursive=1)）
**GitHub API**：[repo 元数据](https://api.github.com/repos/millionco/react-doctor) · [最新 issues](https://api.github.com/repos/millionco/react-doctor/issues?state=open&per_page=20&sort=created&direction=desc) · [issues 搜索 "react 19"](https://github.com/millionco/react-doctor/issues?q=%22react+19%22) · [aidenybai/million](https://github.com/aidenybai/million)
**npm registry**：[react-doctor](https://registry.npmjs.org/react-doctor) · [eslint-plugin-react-doctor](https://registry.npmjs.org/eslint-plugin-react-doctor) · [oxlint-plugin-react-doctor](https://registry.npmjs.org/oxlint-plugin-react-doctor) · [周下载量](https://api.npmjs.org/downloads/point/last-week/react-doctor)
**官方 docs**：[react.doctor/docs/rules](https://react.doctor/docs/rules)（802 条活跃规则、design 类默认禁用） · [react.doctor/docs](https://react.doctor/docs)
**Apace 本地核实**：`package.json`（React 19.2.8 / TS ~7.0.2 / Vite 8 / Vitest 4 / Stryker 10 / 无 ESLint——2026-09-13 复核）
