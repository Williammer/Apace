---
module: apace
mode: plan-backed
updated: 2026-11-25
---

# Test Plan: Apace 十行 — 核心闭环（书库 / 训练 / 伴读 / 首页与记录）

## Scope

- Goal: 验证本地优先速读训练器的核心用户闭环——导入自己的书 → 书库管理 → 训练与评分 → 日常伴读 → 记录与「今日继续」——在浏览器中端到端可用且诚实可信（速度/理解率真实可测，本地数据跨刷新持久，隐私承诺「从不上传」不被 UI 违背）。
- In: 书库与导入（TXT）、三种训练模式与参数（逐词快闪/行组闪视/整段涂黑）、星级回忆评分与 cloze 理解测验、训练结果记录、日常阅读（计时/伴读 Drawer/范围移交/版面设置）、首页今日处方、阅读记录管理。阅读记录管理（`/manage`）作为「训练模式与评分」记录面的直接查看入口一并纳入（用户选择「训练模式与评分」的延伸解释，已在 J-004 声明；如不希望覆盖请在交接时提出）。单角色：开发者本人（本地单用户，无账号体系）。
- Out: 主题族/字体切换 UI（6 族 × 明暗）与移动端响应式（用户 2026-11-25 确认首个计划仅覆盖四个功能面：书库与导入 / 训练模式与评分 / 日常阅读 Reader / 首页与今日继续）；AI 教练/伴读（v1.5+ 未引入）；账号/同步（v1 无）。
- Environment: Chromium（独立测试 profile 或 native run 隔离 context），`http://localhost:5199`（dev server 专用端口，strictPort）；数据全部本地（IndexedDB/Dexie + localStorage），无登录、无网络依赖。

## Sources

| Source  | Evidence snapshot                                                             | Version / retrieval state |
| ------- | ----------------------------------------------------------------------------- | ------------------------- |
| S1 doc  | `PRODUCT.md`（受控引用，仓库内源文件本体）                                    | HEAD cd122cc / passed     |
| S2 doc  | `README.md`（受控引用）                                                       | HEAD cd122cc / passed     |
| S3 code | `src/`（路由层入口分析：router.tsx + routes/*.tsx 全文；lib/db/stage 清单级） | HEAD cd122cc / passed     |
| S4 app  | `.e2e-evidences/explore/apace-plan-r1/`（21 checkpoints）+ 观察日志           | 2026-11-25 会话 / passed  |

Acquisition history: `.e2e-evidences/retrieval-logs/context-retrieval-log.md`（S1–S3 逐条记录，含范围与差异备注）；App 观察：`.e2e-evidences/retrieval-logs/app-observations/apace-plan-r1.md`。
无 Jira/Figma/Linear 声明源（用户 2026-11-25 确认本地文档即需求来源）。未决问题记于 sibling `pending-items.md`。

## Feature map

| ID / feature / business outcome                      | Entry / role                           | Journeys / Cases / gaps                                | Sources                                    |
| ---------------------------------------------------- | -------------------------------------- | ------------------------------------------------------ | ------------------------------------------ |
| F-001 书库与导入：自有书进库、可训练可管理           | `/library` 导入 CTA；单用户            | J-001；TC-001/009/010/011；gap G-1（PDF/EPUB）         | S1 Purpose/书库；S2 书库节；S3 Library.tsx |
| F-002 训练模式与参数：三模式配置、暂停即时改参       | `/train` 配置页模式卡 + 步进器；单用户 | J-002；TC-002/013/015；暂停面板 cp-021                 | S1 三模式红线；S2 三模式节                 |
| F-003 训练结果与测定记录：真实测定、星级、cloze 测验 | `/train` 舞台/结果页；单用户           | J-002；TC-002/003/004；快进不记录=诚实统计             | S1 成功定义/理解测评；S2 理解测评节        |
| F-004 日常阅读（伴读）：计时、TOC、版面、段落跳训练  | `/read`；单用户                        | J-003；TC-006/007/008；gap G-2（隐藏自动暂停）         | S1 日常阅读模式；S2 伴读节                 |
| F-005 首页今日处方：今日继续与趋势                   | `/`；单用户                            | J-002 末端；TC-005；gap G-5（空态未决，pending C-001） | S1 v1 范围/未决项                          |
| F-006 阅读记录管理：历史查看、删除撤销               | `/manage`；单用户                      | J-004；TC-004/014                                      | S2 会话记录节；S3 Manage.tsx               |

Discovery: Explore `apace-plan-r1`（2026-11-25T15:41–15:58+08:00，独立测试 Chrome，21/21 captured，journal `.e2e-evidences/retrieval-logs/app-observations/apace-plan-r1.md`）。发现项 F-obs-1（退化范围 from==to）、F-obs-2（6s 撤销窗口）、F-obs-4（pct=100 合并状态）均记为 observed-only，未提升为 Requirement。

## User journeys

### Journey J-001: 导入一本书并管理它

**Role:** 本地单用户（开发者本人）
**Start:** 空书库（全新 profile/context）
**Path:** `/library` 空态 → 导入 TXT → 已导入卡/书行（想读）→ 行内编辑标签 → 训练/阅读入口可用 → 删除 + 6 秒撤销
**Branches:** 导入成功（默认想读）/ 解析失败（错误条、不入库）；标签自动流转（想读→在读→已读）与自定义标签；删除立即执行 + 窗口内撤销恢复
**Checkpoints:** cp-002 (entry), cp-003 (import success), cp-017 (label edit), cp-018 (delete/undo)

| Branch          | Case              | Coverage and execution state   |
| --------------- | ----------------- | ------------------------------ |
| 导入成功主路径  | TC-001            | Authored                       |
| 标签流转/合并态 | TC-009            | Authored                       |
| 删除+撤销       | TC-010            | Authored                       |
| 解析失败        | TC-011            | Authored                       |
| PDF/EPUB 格式   | Gap G-1（缺样书） | Gap: pending C-004，owner 用户 |

![书库空态与导入入口](./e2e-assets/cp-002.png) (cp-002) ![导入成功：已导入卡与想读标签](./e2e-assets/cp-003.png) (cp-003)

### Journey J-002: 训练一本书并记录测定

**Role:** 本地单用户
**Start:** 书库中已有至少一本书（导入或已有进度）
**Path:** 入口（书库训练按钮/已导入卡/首页处方/Reader 移交）→ `/train` 配置（模式/参数/范围）→ 全屏舞台（训练中/暂停/暂停改参）→ 结束 → 结果页（wpm/事实行）→ 星级 + cloze 测验 → 首页处方出现继续分支
**Branches:** 真实阅读完成 → 记录落库（速度/时长/单位数/理解率/主题）；快进未读 → 不生成记录（诚实统计）；Esc 退出并保存进度；默认范围=章节（无锚点时）
**Checkpoints:** cp-004 (entry config), cp-019 (stage running), cp-020 (paused), cp-021 (pause reconfig), cp-006 (terminal result), cp-008 (rating+quiz), cp-009 (home continue)

| Branch                 | Case                          | Coverage and execution state            |
| ---------------------- | ----------------------------- | --------------------------------------- |
| 涂黑训练真实记录       | TC-002                        | Authored                                |
| 行组闪视配置与整组运行 | TC-015                        | Authored                                |
| 快进不记录             | TC-003                        | Authored                                |
| 星级+测验落库          | TC-004                        | Authored                                |
| 暂停改参不跳不重读     | TC-013                        | Authored                                |
| 首页继续分支           | TC-005                        | Authored                                |
| RSVP 模式长跑          | TC-002 部分覆盖（模式卡切换） | Partial: RSVP 全长计时留待 Gen 决定节奏 |

![训练配置页与章节范围](./e2e-assets/cp-004.png) (cp-004) ![RSVP 舞台运行中](./e2e-assets/cp-019.png) (cp-019) ![星级与理解测验完成](./e2e-assets/cp-008.png) (cp-008) ![首页今日处方继续分支](./e2e-assets/cp-009.png) (cp-009)

### Journey J-003: 日常阅读一本书

**Role:** 本地单用户
**Start:** 书库中已有书；可从 `/read` 选书页或书库「阅读」按钮进入
**Path:** 选书 → 衬线阅读视图（恢复上次位置）→ 三态计时（开始/暂停/继续）→ 读完结算 → 结果卡 + 可选理解测验 → 段落伴读 Drawer（关键词/跳训练）→ 范围 popover 移交训练
**Branches:** 计时窗口只计前进位移（TOC 跳转/翻页/暂停滚动不计费）；无位移窗口 → 不生成记录；版面设置即时生效并持久；范围移交要求 from<to（书末锚点退化行为见 F-obs-1）
**Checkpoints:** cp-011 (entry picker), cp-012 (view), cp-013 (drawer), cp-014 (settle), cp-015 (typography), cp-016 (range handoff)

| Branch             | Case   | Coverage and execution state |
| ------------------ | ------ | ---------------------------- |
| 计时结算           | TC-006 | Authored                     |
| 导航不计费         | TC-006 | Authored                     |
| 段落 Drawer 跳训练 | TC-007 | Authored                     |
| 范围移交训练       | TC-008 | Authored                     |
| 版面设置持久       | TC-012 | Authored（刷新持久断言内）   |

![阅读视图与目录栏](./e2e-assets/cp-012.png) (cp-012) ![伴读 Drawer](./e2e-assets/cp-013.png) (cp-013) ![计时结算卡](./e2e-assets/cp-014.png) (cp-014)

### Journey J-004: 回看与管理训练记录

**Role:** 本地单用户
**Start:** 已有 ≥1 条训练/伴读记录
**Path:** 首页「全部记录 ›」→ `/manage` 记录列表（日期/书/模式/速度/理解率/主题/星级）→ 单条删除 ×（6 秒撤销）/ 清空全部
**Branches:** 删除单条 + 撤销；清空全部（本计划不单独成 Case——与单条撤销同机制，见 coverage note）
**Checkpoints:** cp-010 (entry/terminal)

| Branch        | Case    | Coverage and execution state                     |
| ------------- | ------- | ------------------------------------------------ |
| 单条删除+撤销 | TC-014  | Authored                                         |
| 清空全部      | Gap G-4 | Gap: 同机制低风险，Gen 可顺带断言，不单独成 Case |

![阅读记录列表](./e2e-assets/cp-010.png) (cp-010)

## Combination coverage

结果改变型交互集中在「合并状态显示」规则（Library `statusOf`：标签 × 进度百分比 → 展示状态），为有限有界决策表，展开矩阵：

| Label state             | Progress        | Expected displayed status | Case/Oracle                   | Evidence                  |
| ----------------------- | --------------- | ------------------------- | ----------------------------- | ------------------------- |
| 想读（导入默认）        | 无进度 (0)      | 想读                      | TC-009 / O-1                  | S3 statusOf；cp-003       |
| 想读 → 在读（自动流转） | 有进度（<100%） | 在读 N%                   | TC-009 / O-2                  | S2 标签自动流转；cp-017   |
| 自定义标签              | 有进度（<100%） | 标签 N%                   | TC-009 / O-3                  | S2 自定义标签不动；cp-017 |
| 已读（读完自动流转）    | 100%            | 已读                      | TC-009 / O-5                  | S2 读完→已读              |
| 任意自定义标签          | 100%            | 已读（合并规则覆盖标签）  | TC-009 / O-5；cp-017 observed | S3 statusOf 注释          |

选择理由：状态显示是标签与进度两个维度的有界乘积（≤6 行），全展开无剩余风险。其余交互不改变结果：三模式参数组各自独立校验（min/max/step 互不越界，模式切换只换参数组绑定，TC-002/013/015 分别覆盖涂黑绑定与生效、暂停改参锚定、行组参数组绑定）；范围维度（全文 vs 章节 vs Reader 锚点移交）影响进度映射与测验范围，由 TC-002/008 覆盖；标签筛选 chip × 书行显示交互并入 TC-009 步骤 4；未知交互（大书性能，PRODUCT 未决）为 pending C-008，非「无交互」豁免。

## Data and execution prerequisites

| Risk / data                      | Treatment                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 样书 fixture                     | `e2e/apace/fixtures/sample-book.txt`（三章短文，TXT 标题模式可被 TOC 识别；仓库内自有文件，无版权内容）            |
| IndexedDB 隔离                   | native run 每条测试独立 browser context → 独立 IndexedDB origin，无跨测试共享；Explore 用独立测试 profile          |
| 测试产生的书/记录                | 各 Case 自建自清理（删除入口在 UI 内）；失败残留由 context 丢弃兜底                                                |
| localStorage（cfg/readcfg/last） | context 私有，随 context 释放                                                                                      |
| dev server 端口占用              | 5199 strictPort；native run 由 playwright.config webServer 自启（reuseExistingServer:false），Explore 需先手动启动 |

## Verification recipe

- Launch/Doctor: 应用根=仓库根；`npm run dev -- --port 5199 --strictPort`（AGENTS/README 文档化脚本，用户 2026-11-25 授权 Agent 启动）；readiness = HTTP 200 且 `<title>Apace 十行 · 速读训练</title>`（Explore 会话已于 2026-11-25T15:41+08:00 Doctor 通过，PID 23359）。native run 无需手动启动（webServer 自启，strictPort 保证端口冲突显性失败）。
- Drive（Explore 证据，已完成）: playwright-cli（`npx --no-install playwright cli`，独立测试 Chrome，attach 语义=owned fresh browser）；观察日志与 21 checkpoints 见 `.e2e-evidences/explore/apace-plan-r1/`。
- Drive（native Gen/Run）: 仓库根执行 `zf e2e run -m apace --json`（Playwright Test 1.64.1，config `playwright.config.ts`，project chromium，testDir `tests/ui`）；选择器优先 accessible role/name（书行按钮名如「删除《书名》」、步骤条 aria-label），舞台内部为 ref 直写 DOM（红线 1）——对舞台断言使用文本计数/进度条 transform 等可观测输出，不依赖 React 状态。
- Evidence: Explore `.e2e-evidences/explore/apace-plan-r1/`；观察 `.e2e-evidences/retrieval-logs/app-observations/apace-plan-r1.md`；native Run `.e2e-evidences/run/`（log/execution.json/attachments）。
- Cleanup: 测试自建书/记录通过 UI 删除或 context 丢弃；owned dev server 进程与测试 Chrome 由会话登记并关闭；`.e2e-evidences/` 与 `e2e-assets/` 证据保留。
- Mode/boundary limits: 无外部边界可 mock（全本地）；IndexedDB 为真实生产路径，不以 mock 替代。

## Cases

#### TC-001. 书库 - 导入 TXT 生成可训练的书. @smoke

**Journey:** J-001 / 导入成功主路径
**Sources:** S1 书库管理（标签自动流转、最近置顶）；S2 书库节；S3 Library.tsx 导入流程
**Role:** 本地单用户
**Preconditions:** 全新 context（空 IndexedDB），`/library` 空态
**Data:** `e2e/apace/fixtures/sample-book.txt`（三章短文）
**Cleanup:** 删除本 Case 导入的书（UI 删除，不依赖后续 Case）
**Failure:** 导入卡/chips/书行任一未出现，或导入后书不可进入训练

**Steps:**

1. 打开 `/library`
   - expect: O-1: 标签筛选 chips 显示「全部 0」「想读 0」，且出现空态文案「这个标签下还没有书」
2. 点击「导入本地书籍」，通过 file chooser 上传 `sample-book.txt`
   - expect: O-2: 出现「已导入 1 本」卡片，行内含书名与「698 字符」级字符数，chips 变为「想读 1」
3. 观察书行
   - expect: O-3: 书行显示「导入 · <字符数> 字符 · 想读」，并带 训练/阅读/编辑/删除 四个动作按钮
4. 点击已导入卡上的「开始训练」
   - expect: O-4: URL 为 `/train?book=<id>`，配置页标题含书名、显示「全文 698 字符」级字符数，且「训练范围」按章节列出三个「第N章」选项（TXT 标题 TOC 被识别）

#### TC-002. 训练 - 整段涂黑真实跑完并生成测定记录. @smoke

**Journey:** J-002 / 涂黑训练真实记录
**Sources:** S1 训练模式三模式 + 成功定义（速度可测提升）；S2 三模式/会话记录节；S3 Train.tsx recordSession
**Role:** 本地单用户
**Preconditions:** 空库 context 导入 sample-book.txt（同 TC-001 步骤 1–2），无历史记录
**Data:** 涂黑模式，每行间隔调至 0.1 秒（步进器 − ×9），默认章节范围（第一章）
**Cleanup:** 结束后经 `/manage` 无需清理（context 独立）
**Failure:** 无记录落库、wpm 为 0 或非有限值、记录缺失模式/主题维度

**Steps:**

1. 在 `/train` 配置页点击「整段涂黑」模式卡，将「每行间隔（秒）」减至 0.1
   - expect: O-1: 步进器值显示 0.1，参数组含「正文字号」「逐词高亮引导」「已读段落涂黑」
2. 点击「开始训练」进入舞台，等待至多 30 秒
   - expect: O-2: 自动进入「阅读完成」结果页，大数字 wpm > 0，事实行含 模式=整段涂黑、总量（字）>0、用时 <30 秒、范围「0–36%」级百分比区间（记录 W₂=结果页 wpm、U₂=总量、T₂=用时）
3. 打开 `/manage`
   - expect: O-3: 阅读记录恰好新增 1 条，行内速度与结果页 wpm 相等（行内「<W₂>/分」）、模式「整段涂黑」、明暗标记（☀ 亮）——测得的 wpm 不得是另一个未经解释的数字（总量/用时的事实一致性由 O-2 的结果页事实行承载）

#### TC-003. 训练 - 快进未读不生成测定记录. @edge

**Journey:** J-002 / 快进不记录（诚实统计）
**Sources:** S1 专业=诚实的坐标轴；S3 Train.tsx Result rec=null 分支（observed，未提升为独立 Requirement——由产品原则支撑）
**Role:** 本地单用户
**Preconditions:** 空库 context 导入 sample-book.txt，先记录 `/manage` 记录数为 0
**Data:** RSVP 默认参数；跳步粒度 = 一段闪视
**Cleanup:** context 独立
**Failure:** 快进后仍生成记录，或结果页显示 wpm

**Steps:**

1. `/train` 默认（逐词快闪）点击「开始训练」
   - expect: O-1: 舞台出现训练中状态与单位计数（如「0 / 232 字 · 0%」级）
2. 连续按 ArrowRight 跳步直到到达终点（约 10 次 × 25 单位）
   - expect: O-2: 结果页显示「未记录」，大数字为「—」，事实区文案含「没有实际阅读」级表述，无 wpm 数字
3. 打开 `/manage`
   - expect: O-3: 记录数仍为 0（快进不落库）

#### TC-004. 训练 - 星级回忆评分与理解测验计入记录. @smoke

**Journey:** J-002 / 星级+测验落库
**Sources:** S1 训练后以星级回忆评分记录会话 + 理解测评（cloze 本地客观）；S2 理解测评节；S3 Train.tsx rateSession/setSessionComp
**Role:** 本地单用户
**Preconditions:** 空库 context 导入 sample-book.txt；以 TC-002 步骤 1–2 的方式完成一次真实训练并停在结果页
**Data:** 评 4 星；测验三题全部选择正确答案（正确答案=原文词句，来自样书文本）
**Cleanup:** context 独立
**Failure:** 评分/理解率未反映在 `/manage` 记录行，或测验得分与作答不符

**Steps:**

1. 在结果页点击「4 星」
   - expect: O-1: 出现「已评 4 星」状态文本
2. 点击「做理解测验」，三题依次选择正确选项（如「一目十行」「非神话」「完成同样」），每题后点击「下一题」/最后一题点「看理解率」
   - expect: O-2: 每题作答后显示「答对了。原句：…」级原文对照；结束后出现「本次理解率 100%」
3. 打开 `/manage`
   - expect: O-3: 最近一条记录行含「理解 100%」与「★4」

#### TC-005. 首页 - 今日处方显示继续分支并可回到训练. @smoke

**Journey:** J-002 / 首页继续分支
**Sources:** S1 v1 范围（「今日继续」卡片是每日安排全部）；S3 Home.tsx cont/contBook 逻辑
**Role:** 本地单用户
**Preconditions:** context 内有一本有进度的书（完成一次 TC-002 式训练，进度 <100%）且已评过理解率
**Data:** 既有进度（36% 级）
**Cleanup:** context 独立
**Failure:** 处方卡缺失、不显示继续百分比、按钮不可回训练

**Steps:**

1. 打开 `/`
   - expect: O-1: 「今日处方」卡显示书名与「继续已读 N% · <模式名>」级文案，显示 下限/上限（字/分）与「上次理解率」或「上次速度」
2. 点击「继续训练」
   - expect: O-2: 跳转 `/train?book=<id>&cont=1`（或等价搜索参数），配置页可正常开始训练；训练范围默认起点锚在进度所在章节（resume 锚点语义待 C-002 确认，此处仅断言可进入且范围选择器可用）

#### TC-006. 伴读 - 计时只计真实阅读位移. @edge

**Journey:** J-003 / 计时结算 + 导航不计费
**Sources:** S2 三态计时（暂停时间不计入净时长）；S1 无干扰计时；S3 Reader.tsx bankTimed/navRef（observed）
**Role:** 本地单用户
**Preconditions:** context 导入 sample-book.txt，进入 `/read?book=<id>`
**Data:** 两段计时窗口：①滚动阅读 ②仅 TOC 跳转/翻页
**Cleanup:** context 独立
**Failure:** 导航位移被计费，或滚动阅读不计费

**Steps:**

1. 点击「计时阅读」开始，滚轮下滚两屏，点击按钮暂停约 3 秒，再继续，随后「读完结算」（自动化记录本步骤墙钟跨度 Wₛ）
   - expect: O-1: 「本次日常阅读」卡出现，字数 >0、含「字/分钟」速度与 coach 行；卡片「用时」< Wₛ（暂停的约 3 秒不计入净时长——S2 三态计时规则）
2. 再次点击「计时阅读」开始新窗口，点击 TOC「第三章」（或连续「下一页」）移动位置后直接「读完结算」，不做滚轮阅读
   - expect: O-2: 结果卡文案含「计时期间没有推进到新的阅读位置，本次未生成记录」级表述，且 `/manage` 不新增记录

#### TC-007. 伴读 - 段落 Drawer 提供关键词并可跳转训练. @smoke

**Journey:** J-003 / 段落 Drawer 跳训练
**Sources:** S1 任一段落一键进入该段闪视训练；S2 一键跳转；S3 Reader.tsx trainFromPara
**Role:** 本地单用户
**Preconditions:** context 导入 sample-book.txt，进入阅读视图
**Data:** 点击第一个正文段落（第一章下）
**Cleanup:** context 独立
**Failure:** Drawer 不出现、信息缺失，或跳转训练丢失段落锚点

**Steps:**

1. 点击正文中第一个正文段落
   - expect: O-1: 「伴读」Drawer 出现，显示「第 N/21 段 · M 字 · 已读 P%」级进度行、关键词（≤3 个）与「用本段做闪视训练」按钮
2. 点击「用本段做闪视训练」
   - expect: O-2: 跳转 `/train?book=<id>&cont=1` 级训练入口，配置页正常渲染（保留默认模式与参数组）

#### TC-008. 伴读 - 范围 popover 移交训练并预选范围. @smoke

**Journey:** J-003 / 范围移交训练
**Sources:** S2 训练范围；S3 Reader.tsx toggleRange/trainRange + Train from/to 校验
**Role:** 本地单用户
**Preconditions:** context 导入 sample-book.txt，进入阅读视图并停留在中段（非书末，避免 F-obs-1 退化锚点）
**Data:** 以第二章内段落为锚点（from<to）
**Cleanup:** context 独立
**Failure:** 移交后配置页不显示范围、或 from/to 参数丢失

**Steps:**

1. 翻页/滚动使当前段落位于第二章，点击工具条「范围」
   - expect: O-1: 「训练范围」popover 出现，RangePicker 可用（按章节/按页数/按时长三种方式）
2. 点击「用此范围训练」
   - expect: O-2: 跳转 `/train?book=<id>&from=<n>&to=<m>` 且 from < to；配置页「训练范围」区域显示与锚点一致的范围（非默认第一章）

#### TC-009. 书库 - 标签自动流转与合并状态显示. @edge

**Journey:** J-001 / 标签流转/合并态（组合矩阵载体）
**Sources:** S2 标签自动流转（在读/已读、自定义不动、最近置顶）；S3 statusOf；组合矩阵见上文
**Role:** 本地单用户
**Preconditions:** 空库 context 导入 sample-book.txt
**Data:** 自定义标签「样书」；进度经由一次涂黑训练产生
**Cleanup:** context 独立
**Failure:** 标签不流转、自定义标签被覆盖、或状态显示与矩阵行不符

**Steps:**

1. 导入后观察书行（无进度）
   - expect: O-1: 状态显示「想读」（矩阵行 1）
2. 用 TC-002 方式完成一次部分训练（进度 <100%），回到 `/library`
   - expect: O-2: chips「想读 0」「在读 1」，书行状态显示「在读 N%」（矩阵行 2，自动流转）
3. 行内编辑标签为「样书」并保存
   - expect: O-3: 自定义 chip「样书 1」出现，书行状态显示「样书 N%」（矩阵行 3，自定义不被预设覆盖）
4. 点击「样书」chip，再点击「全部」chip
   - expect: O-4: 「样书」chip 激活时列表仅显示该书（aria-pressed=true），切回「全部」恢复完整列表（chip 筛选 × 书行显示交互）
5. 再次训练推进进度至 100%（或使进度到达书末）
   - expect: O-5: 书行状态显示「已读」（矩阵行 4/5：读完自动流转与合并规则），chips 出现「已读」

#### TC-010. 书库 - 删除级联清记录且 6 秒内可撤销. @edge

**Journey:** J-001 / 删除+撤销
**Sources:** S1 删除 6 秒撤销；S2 立即执行 + 6 秒撤销窗口；S3 Library.tsx removeBook 级联
**Role:** 本地单用户
**Preconditions:** context 导入 sample-book.txt 并产生 ≥1 条训练记录（TC-002 方式），记录 `/manage` 记录条数
**Data:** 既有书 + 记录
**Cleanup:** 撤销后数据完整保留；不撤销路径由 context 丢弃
**Failure:** 删除后记录残留，或窗口内撤销未恢复

**Steps:**

1. 在 `/library` 点击该书「删除」
   - expect: O-1: 书行立即消失（chips 全部计数 -1），出现 toast「已删除《<书名>》及 <N> 条记录」与「撤销」按钮
2. 打开 `/manage`
   - expect: O-2: 记录列表为空（级联删除，记录数 0）
3. 在 6 秒窗口内回到 `/library` 点击 toast「撤销」（自动化需在窗口内快速执行）
   - expect: O-3: 书恢复且 `/manage` 记录条数恢复为删除前数量；书行状态仍显示删除前的进度百分比（progress 行一并恢复，未成孤儿）
4. 等待 7 秒以上（首次删除的撤销窗口必然已过），确认 toast 已消失且书未被再次恢复/删除
   - expect: O-4: 撤销入口随窗口关闭（toast 不常驻），书保持步骤 3 恢复后的状态（本步仅钉住撤销入口随窗口消失；「过期后删除永久化」的完整序列——删除后不撤销——由 S2「6 秒内可撤销」的原文契约与 O-2 的已删空态共同支撑，未单独成步）

#### TC-011. 导入 - 无效文件解析失败不落库. @negative

**Journey:** J-001 / 解析失败分支
**Sources:** S3 Library.tsx onFiles errs → role=alert 错误条（observed 结构）；S1 本地解析承诺（失败也不能静默入库）
**Role:** 本地单用户
**Preconditions:** 空库 context，`/library` 空态；fixture：内容为非 PDF 字节的 `broken.pdf`
**Data:** 损坏 PDF（文本字节伪装 .pdf 扩展名）
**Cleanup:** 无入库数据；错误条点击关闭
**Failure:** 损坏文件被静默入库，或无错误提示

**Steps:**

1. 点击「导入本地书籍」上传 `broken.pdf`（伪 PDF 文本文件）
   - expect: O-1: 出现 `role=alert` 错误条，含「解析失败」级文案与文件名，且书库 chips 计数不变（全部 0）
2. 点击错误条
   - expect: O-2: 错误条消失，书库仍为空态

#### TC-012. 持久性 - 本地数据跨刷新保留. @edge

**Journey:** J-001/J-003 交叉（本地优先承诺）
**Sources:** S1 数据全部本地跨刷新持久；S2 local-first by design；S3 Dexie 持久层
**Role:** 本地单用户
**Preconditions:** context 导入 sample-book.txt、完成一次训练并评星/测验（TC-004 步骤 1–2）、Reader 中调整版面设置（行高或字号一次）
**Data:** 既有书/记录/版面配置
**Cleanup:** context 独立
**Failure:** 刷新后书/进度/记录/版面任一丢失

**Steps:**

1. 在阅读视图点「Aa」增大字号一档，记录当前进度百分比
   - expect: O-1: 「Aa」popover 内字号步进值显示增大后的值，正文立即按新字号渲染
2. `page.reload()` 后依次检查 `/library`、`/manage`、`/read?book=<id>`
   - expect: O-2: 书仍在且状态/标签不变；记录行仍含星级与理解率
   - expect: O-3: 阅读视图恢复上次阅读位置（进度百分比一致），版面设置（字号）保持调整后的值

#### TC-013. 训练 - 暂停改参位置不跳不重读. @edge

**Journey:** J-002 / 暂停改参（红线 2：单位偏移锚定）
**Sources:** S1 红线（进度只存单位偏移）+ S2 暂停时实时改配置位置锚定不跳不重读；S3 Train.tsx setCfg reconfig
**Role:** 本地单用户
**Preconditions:** context 导入 sample-book.txt；RSVP 模式
**Data:** 训练中暂停；改 字号 +10、速度 +100
**Cleanup:** context 独立
**Failure:** 改参后进度归零、回跳已读位置、或计数跳变

**Steps:**

1. 开始 RSVP 训练，等待约 3 秒后按 Space（或点击舞台中央）暂停
   - expect: O-1: 状态显示「已暂停 · 点击中央暂停/继续」，单位计数停在某值 K（K>0）
2. 点击「配置」打开暂停面板，记录此刻单位计数，再增大「字号」与「速度」各一档
   - expect: O-2: 面板标题含「训练配置 · 即时生效」，步进值更新且立即生效；改参前后单位计数保持 K 不变（暂停期间配置面板不推进位置）
3. 点击中央继续，观察单位计数
   - expect: O-3: 恢复后第一帧计数 == K（无单位丢失、无前跳），随后单调递增（不回到 0、不回跳），舞台字号立即按新值渲染

#### TC-014. 记录 - 单条删除与撤销. @smoke

**Journey:** J-004 / 单条删除+撤销
**Sources:** S2 删除后 6 秒内可撤销；S3 Manage.tsx removeSession
**Role:** 本地单用户
**Preconditions:** context 内有 ≥1 条记录（TC-002 方式），记录条数 N
**Data:** 既有记录
**Cleanup:** 撤销后记录保留
**Failure:** 删除未生效、撤销失败或误删其他记录

**Steps:**

1. 在 `/manage` 点击某条记录的「×」
   - expect: O-1: 该行消失，列表计数 N-1，出现「已删除一条记录」toast 与「撤销」
2. 在 6 秒内点击「撤销」
   - expect: O-2: 该行恢复，列表计数回到 N，且行内容（速度/星级）与删除前一致

#### TC-015. 训练 - 行组闪视参数组、整组粒度与退出保存. @edge

**Journey:** J-002 / 行组闪视配置与整组运行
**Sources:** S1 行组闪视（秒/行 0.2–2s、1–5 行可见）；S2 行组闪视节（行在段内打包、不跨段粘连、整组翻页）；S3 Train.tsx flash 参数组与 skipWord
**Role:** 本地单用户
**Preconditions:** 空库 context 导入 sample-book.txt（同 TC-001 步骤 1–2）
**Data:** 行组闪视模式；同屏行数调至 3
**Cleanup:** context 独立
**Failure:** flash 模式复用 RSVP 参数组、跳步粒度不是整组、或退出不保存进度

**Steps:**

1. 在 `/train` 配置页点击「行组闪视」模式卡
   - expect: O-1: 参数组切换为 速度（秒/行）/同屏行数/每行字数/字号/垂直偏移（RSVP 的「速度（字/分钟）/每次闪视字数」消失，与 S2 模式参数表一致）
2. 将「同屏行数」增至 3，点击「开始训练」
   - expect: O-2: 舞台一次呈现多行行组（≥2 行文本同屏翻组，非单字闪现），状态行显示「训练中」
3. 观察跳步控件
   - expect: O-3: 跳步按钮语义为整组（控件标签含「一组」，与 S1「行组整组切换」验收基线一致）
4. 按 Esc 退出
   - expect: O-4: 回到配置页（退出并保存）；`/library` 书行状态转为「在读 N%」（进度已落库）

## Coverage notes

- 「清空全部」与单条删除共用 useUndoStack 机制，风险低（G-4 不单独成 Case，Gen 顺带断言可见性）。
- 页签隐藏自动暂停（S2 平台行为）E2E 无法可靠伪造 `document.hidden` → gap G-2，建议单元层断言 visibilitychange 处理器存在。
- 暗色主题训练（记录 ☾ 维度）未取证 → gap G-3（Gen/维护补充）。
- 快进不记录的 Oracle 依据为 S1 产品原则（诚实统计）+ S3 observed 分支；若用户认为快进也应记录，为业务语义变更，需 scoped Decision（pending C-003 关联范围移交、C-005 关联本条）。
