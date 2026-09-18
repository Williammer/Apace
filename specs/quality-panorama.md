# 质量全景 — Apace 质量工具链登记册

> **定位**：活文档。记录每个质量维度的工具、门禁接入、当前基线和维护动作。
> 调研证据与选型推理见 `specs/research/`（各工具的带日期笔记），本文件只记结论和状态。
>
> 建立：2026-09-13 ｜ 最后核对：2026-09-13（首次建立，全部状态本地实证）

---

## 维护协议

**何时更新本文件**（任何一个发生即改，并更新"最后核对"日期）：

1. 增删任何质量工具或 npm script
2. `verify` 门禁链发生变化（加步、改序、换工具）
3. 任一棘轮收紧或重置（见"棘轮机制"节）
4. 某个"待补维度"的触发条件达成、维度落地
5. 季度性重盘：按 `specs/research/quality-panorama.md` 的维度清单重新核对完备度

**gate 维护原则**（沿用既定决策）：

- 新工具先进按需 script，观察期后再进 `verify` —— 除非信号是确定性零容忍（如死代码）
- 遗留债务用棘轮（基线快照）接纳，不用清理阻塞门禁
- 不进 verify 的信号只是信息，进了 verify 才是约束

---

## 全景表

图例：✅ 已覆盖且进门禁 ｜ ◐ 部分覆盖 ｜ ❌ 缺席（见"待补维度"）

| # | 维度 | 工具 / 配置 | 门禁 | 当前基线（2026-09-13） | 状态 |
|---|---|---|---|---|---|
| 1 | 类型检查 | `tsc -b`（strict、noUnusedLocals/Parameters、verbatimModuleSyntax） | verify ✓ | 零错误 | ✅ |
| 2 | Lint + React 反模式 | oxlint 1.82 + tsgolint（typeAware）+ react-doctor 插件 | verify ✓ | 12 规则全 warn；现存 1 警告（`Train.tsx:457` no-reset-all-state-on-prop-change） | ✅ |
| 3 | 格式 | prettier 3.9 + husky pre-commit | verify ✓ | 全绿 | ✅ |
| 4 | 纯逻辑单测 | vitest 4.1.11（node env） | verify ✓ | 3 文件 / 27 用例（graphemes、session、units） | ✅ |
| 5 | 静态结构 / 死代码 | fallow 3.24（死代码零容忍；复杂度/重复走基线棘轮） | verify ✓（`fallow audit`，base=HEAD） | 死代码 0；复杂度/重复基线见棘轮节 | ✅ |
| 6 | 变异测试 | Stryker 10（mutate: `src/lib/**/*.ts`，perTest） | 按需 `npm run mutation` | 未跑全量基线 | ✅ |
| 7 | 测试覆盖率 | `@vitest/coverage-v8` 4.1.11 + `test:coverage` + 阈值棘轮（vite.config） | CI（`test:coverage` exit 1 拦截） | `src/lib/**` 递归 lines 28.24 / branches 16.18（autoUpdate 棘轮，写测试自动上调）；全仓 10.9% | ◐→✅ 2026-09-13 |
| 8 | a11y（lint 层） | react-doctor 插件 jsx-a11y 子集：13 条规则（alt-text、aria-*、html-has-lang、click-events-have-key-events 等） | verify ✓（全 warn，观察期后逐条升 error） | 当前 0 发现 | ◐→✅ 2026-09-13 |
| 9 | 组件/DOM 测试 | — | — | node env 不含 DOM；组件层不可测 | ❌ |
| 10 | E2E 浏览器测试 | — | — | 核心交互（RSVP 50–200ms/词）零端到端验证 | ❌ |
| 11 | 视觉回归 | — | — | — | ❌ |
| 12 | 运行时 a11y（axe） | — | — | — | ❌ |
| 13 | 包体预算 | 仅 vite 默认 >500kB 警告；**CJK 字体已子集化**（cn-font-split → `public/fonts/kai-w03|w05`，366+292 个 unicode-range woff2 分片，`<link>` 于 index.html） | 无 | 46MB 裸 TTF 移出构建产物；`index.js` 951kB（vite 警告仍在，size-limit 仍 skip） | ◐ 2026-09-13 |
| 14 | CI | `.github/workflows/verify.yml`（push/PR → verify + dead-code + audit --base origin/main + test:coverage） | **待首跑**（随下次 push 生效） | 四步均已本地实测绿 | ❌→◐ 2026-09-13 |
| 15 | 依赖漏洞扫描 | `npm audit` 在镜像源下报错不可用 | — | 未扫描 | ❌ |
| 16 | 依赖更新 | — | — | — | ❌ |
| 17 | PWA / 离线打包 | —（应用已 local-first via IndexedDB） | — | — | ❌ |
| 18 | i18n 工具 | — | — | 中文单语，按设计 N/A | — |

## 门禁地图

**pre-commit（husky）→ `npm run verify`**，六步全过才放行：

```
lint (oxlint + tsgolint + react-doctor)
  → fallow audit (base=HEAD；死代码新增即拦；复杂度/重复对比已提交基线)
  → prettier --check .
  → vitest run
  → tsc -b
  → vite build
```

**按需**：`npm run mutation`（Stryker）｜ `npm run audit:code`（fallow 全量报告）｜ `npm run test:coverage`（覆盖率报告）

**CI（未建）**：规划复用 verify + audit:code + test:coverage；注意 husky 需 `env: HUSKY=0`，且 `fallow audit` 的 `base:HEAD` 在全新 checkout 上 diff 为空——CI 里真正的门禁是已提交的 ratchet 基线（`audit:code`）。

## 棘轮机制

现状快照为已接受债务，只拦恶化、自动收紧。三个棘轮 + 收紧方法：

| 棘轮 | 载体 | 拦截 | 收紧方法 |
|---|---|---|---|
| fallow 复杂度 | `fallow.health.baseline.json`（已提交） | 超基线的新复杂度 | 重构后 `npx fallow health --save-baseline fallow.health.baseline.json` |
| fallow 重复 | `fallow.dupes.baseline.json`（已提交） | 超基线的新克隆 | 重构后 `npx fallow dupes --save-baseline fallow.dupes.baseline.json` |
| 覆盖率（2026-09-13 已建） | vite.config `test.coverage.thresholds`（`src/lib/**/*.ts`: lines 28.24 / branches 16.18） | 低于阈值的行/分支 | 写测试后 autoUpdate 自动上写（已验证：实测值自动回写配置） |

## 待补维度与触发条件

判定详情见 `specs/research/quality-panorama.md`（2026-09-13，一手来源核实）。

**建议立即（2026-09-13 已全部落地）**：

1. ~~a11y lint 启用~~ ✅ 13 条规则进 `.oxlintrc.json`，当前零发现
2. ~~覆盖率阈值~~ ✅ `src/lib/**` 棘轮 28.24/16.18 起，autoUpdate 已验证自动回写
3. ~~CI~~ ✅ `verify.yml` 已写，四步本地实测绿；**待下次 push 首跑**
4. ~~CJK 字体子集化~~ ✅ cn-font-split 7.6.8；366+292 分片；构建产物 46MB TTF 清零；浏览器运行时双字重按需加载已实证（fonts.check + 网络分片 200）；重建命令在 `src/index.css` 头部注释

**下一波（触发即动）**：

| 维度 | 方案 | 触发条件 |
|---|---|---|
| E2E / 组件测试 / axe / 视觉回归 | Playwright 一个 runner 通吃（webServer 接 `npm run dev`；组件用 story-gallery） | 首次部署，或 RSVP 流程频繁改动 |
| 漏洞扫描 | osv-scanner（读本地 lockfile 查 api.osv.dev，不受镜像源影响） | CI 建立 |
| 依赖更新 | Renovate `config:semverAllWeekly` | CI 建立 |

**明确不加（除非触发）**：jsdom/RTL 与 vitest browser mode（Playwright 组件模式覆盖）｜独立视觉回归工具（Playwright 内置）｜size-limit（vite 警告已在报）｜PWA（公网部署 + 弱网用户）｜i18n（第二语言出现）

## 证据索引

- `specs/research/quality-panorama.md` — 2026-09-13 完备度调研，全部判定的一手来源引用
- `specs/research/fallow-for-apace.md` — fallow 选型、安装实录、base/基线两课
- `specs/research/react-doctor-report.md` — react-doctor 调研 + oxlint 插件形态采纳记录
- `specs/research/crap-typescript-for-apace.md` — 跳过决策（Stryker 信号严格更强）
- `specs/research/eslint-typescript-tooling-2026.md` — lint 栈选型
- `specs/research/stack-selection-report.md` — 技术栈总选型
