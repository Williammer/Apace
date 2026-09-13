# 速读训练阅读应用 — 技术选型完整报告

**日期**: 2026-08-17　|　**状态**: 选型闭环，可开工 Stage 0
**方法**: 全部结论基于一手来源（官方文档、GitHub 仓库/API、npm registry、WebKit/MDN），每条关键论断附出处；调研当日版本号均已核实。
**明细文件**: 本报告为整合版。分项全文见同目录：`agent-native-evaluation.md`、`mobile-stack-comparison.md`、`backend-selection.md`、`architecture-decision.md`（ADR）。

---

## 0. 产品背景与约束

**产品**：导入用户自己的 PDF/EPUB/TXT 书籍进行阅读与速读训练的 Web 应用，对标 jiyili.net（尚忆在线训练：闪视/涂黑模式、秒/行 0.2–2s、1–5 行可见）。

**已有资产**：`prototype/index.html` —— 单文件可运行的引擎（PDF.js + JSZip 手写 OPF/spine 解析，未用 epub.js），三个训练器（RSVP 逐词闪示含 ORP 字母高亮、行组闪视、段落渐进涂黑），CJK 计速（字/分）。2026-08-17 已在浏览器验证 TXT/PDF/EPUB 导入与全部训练模式。胜出 UI 为 variant C。

**团队约束**：单人开发者 + AI 编码代理。

**决定选型方向的三个产品特征**：

1. **Timing-critical UI**：RSVP 每词 50–200ms 更新（300–1500 WPM），ORP 高亮随词刷新——这是渲染路径上最敏感的需求
2. **CJK 长文阅读**：禁则排版（kinsoku）、两端对齐、中文标点处理是阅读体验的基本盘
3. **"AI 时代文章阅读"场景**：用户需要从其他 App 分享文章/链接进本应用（share-into-app）

**Agent 层定位**（重要）：书籍问答、章节摘要、自适应训练计划——是**第二层增值**，且多为无状态的 text-in/text-out LLM 调用，不需要 agent runtime 的 memory/jobs/handoffs。差异化在 UX，不在基础设施。

---

## 1. 决策链总览

四轮选型不是独立决策，是**约束链**——每一轮的结论收紧下一轮的空间：

| 轮次 | 问题 | 结论 | 传递给下一轮的约束 |
|---|---|---|---|
| 1 | agent-native 作为应用基座？ | **否**（5 个月 0.x 全栈框架，零阅读器能力） | 核心资产 = 已验证的 Web 引擎 → Web 运行时绑定 |
| 2 | 移动端选型？ | **Web 引擎 + Capacitor 壳**（非 RN/Flutter） | 壳要求静态产物 → 全栈前端框架出局 |
| 3 | 前端框架与后端？ | **Vite SPA + TanStack 客户端库**，后端按需生长 | 前后端解耦 → 后端永远可替换 |
| 4 | 补丁与定稿 | 本地优先 + Day-0 义务 + 分阶段后端 | 最终架构（见 §5） |

---

## 2. 第一轮：agent-native（BuilderIO）作为应用基座

### 2.1 它是什么（先纠名）

**agent-native 不是 React Native 框架。** 它是"Agent 优先"的**全栈 Web 框架**：React 19 + Vite + Nitro 服务器（beta 版锁定）+ Drizzle SQL + better-auth，聊天层内嵌 `@assistant-ui/react` + Vercel AI SDK，Node ≥22.22.0（来源：`packages/core/package.json`）。

- **"移动端"** = 私有 Expo WebView 壳（`react-native-webview` 加载部署好的 Web 应用，未发布到 npm）；**"桌面端"** = 私有 Electron 包。没有原生渲染路径。
- **核心原语**：`defineAction()` 一处定义同时暴露给 UI / HTTP / CLI / MCP / A2A / jobs；客户端 hooks `useActionQuery` / `useActionMutation` / `useDbSync` / `useSendToAgentChat`；组件 `<AgentSidebar>` / `<AgentPanel>`；同步模型为 SSE + 轮询（明确不用 WebSocket）（来源：agent-native.com/docs/actions、/docs/faq）。
- **自我定位**：官方 FAQ 明说"是 framework 不是 library"，"最好从零按它的方式建"。

### 2.2 核实事实

| 维度 | 核实结果 | 出处 |
|---|---|---|
| 首发时间 | 2026-03-12（调研日约 5.2 个月大） | GitHub API + npm registry |
| 当前版本 | 0.159.1（pre-1.0；首日两次抽样 30 天发布量 231 与 79 个，口径有别，量级一致：日均约 2.6–7.7 版） | npm registry |
| 社区 | 4,515 stars / 57 contributors；顶部提交者为 Builder.io 创始人 + 2 个机器人 | GitHub API |
| License | README 与 package.json 声明 MIT，**但仓库无 LICENSE 文件**，GitHub API 报 `license: None` | 仓库根目录 |
| 生产用户 | 查无第三方生产部署记录 | repo/docs |
| Beta 锁定 | Nitro `3.0.260415-beta`；移动/桌面为私有 0.1.x 包 | package.json |

### 2.3 对阅读器应用提供了什么——以及没什么

**提供**（全部是 Agent 侧、且是次要需求）：持久化聊天线程、带工具/技能/记忆的 agent runtime、上下文感知（agent 知道当前路由/选区）。

**零提供**（全部是产品核心）：

- 文档解析/渲染：核心唯一的上传 action 是 `upload-image`；仓库自身规则**明确禁止 PDF/ZIP 入 SQL**（只能 blob 存储 + 自备 provider）（`AGENTS.md` "Data And Security"）
- 无分页引擎、无 CJK 排版、无阅读进度/书签、无任何 RSVP/时序原语——**文档全库搜不到 rAF/动画时序内容**
- 15 个官方模板（mail/clips/content/analytics/design/slides/voice…）没有一个近似阅读器

### 2.4 结论

**不适合作为基座。** 六条理由（详见 `agent-native-evaluation.md` §Fit verdict）：与产品最难的 80% 零重叠；把零后端原型倒转为 server+SQL+auth 的 SaaS 架构；churn 风险；无 LICENSE 文件的法务瑕疵；移动端本来就是 WebView 壳；**聊天层可分离**——它内嵌的 assistant-ui + AI SDK 可以在普通 Vite 应用里独立使用，零框架税拿到同样的聊天能力。

---

## 3. 第二轮：移动端选型

### 3.1 决策轴

与一般 App 不同，本产品的选型轴是：**引擎复用率**（PDF.js+JSZip 已验证）、**RSVP 时序可靠性**（50–200ms）、**CJK 渲染质量**、**PDF/EPUB 生态**、**AI 生态**（JS 优先）、**分享导入**（AI 阅读场景的刚需）、单人开发成本、长期风险。

### 3.2 五方案要点

**(a) 纯 PWA**
- 前台 rAF 不受限（Chrome DevRel 明确推荐动画走 rAF 而非 timer）；HTML 规范对嵌套 setTimeout 的 4ms 钳制与 50–200ms 区间无关
- **致命缺口**：iOS 至今不支持 Web Share Target（WebKit bug 194593，2022 年开至今仍 open）——"从别的 App 分享进来"在 iOS PWA 上**不可能**；File Handling API 仅 Chromium
- iOS 16.4 起安装到主屏的 PWA 支持 Web Push；WebKit 7 天 ITP 存储清理明确豁免主屏 Web App

**(b) Capacitor（+Tauri v2 备注）**
- Cap 8（2025-12-09 发布，16,328 stars，约 93 万下载/周）；**现有引擎零改动**跑在 WKWebView/Android WebView，时序特性与已验证的 prototype 完全一致
- 文件选择 `@capawesome/capacitor-file-picker`；**接收分享**需原生 iOS Share Extension（Cap-go capacitor-share-target / capawesome 插件，几百行 Swift 的有界工作量）
- Tauri v2 移动端 2024-10 stable（110k stars）但移动插件生态与社区反馈明显更糙，对本产品无收益

**(c) React Native（Expo）**
- New Architecture（bridgeless/Fabric）自 0.76 起默认；但**官方性能文档明确把"JS 线程上的更新"列为掉帧路径**；Reanimated 4 worklet 跑 UI 线程却**无法更新 React 文本**——RSVP 逐词换文本恰好坐在文档警告的路径上
- Android `textAlign: justify` 两个未修 bug（facebook/react-native#30332、#50859）——CJK 长文两端对齐的直接打击
- 引擎故事：react-native-pdf 可用但**没有维护中的 RN 原生 EPUB 引擎**（epub.js 活跃度低，实际还是进 WebView）；Readium 仅有 Swift/Kotlin 版
- AI 生态强（AI SDK 官方 Expo 指南）

**(d) Flutter**
- **时序最优**：Impeller 是 iOS 唯一渲染器（着色器预编译消除首次动画卡顿），5–20Hz 文本更新是普通 rebuild，无 JS 桥
- **引擎归零 + 生态断档**：Dart 的 EPUB 库（epubx / epub_view）2023-06 起未更新；Dart AI SDK（anthropic_sdk_dart / openai_dart）活跃但 pub.dev **无 verified publisher**

**(e) 双原生 / KMP**
- 各维度天花板（CADisplayLink/Choreographer、CoreText 级排版、Readium 原生引擎），但双份重写，单人不可辩护——它赢的"亚帧级控制"不是 50–200ms 需求所要的

### 3.3 评分表（1–5，为本产品打分）

| 维度 | PWA | **Capacitor** | RN (Expo) | Flutter | 原生/KMP |
|---|---|---|---|---|---|
| 引擎复用 | 5 | **5** | 3 | 1 | 1 |
| 时序可靠性 @50–200ms | 4 | 4 | 3 | **5** | **5** |
| CJK 质量 | 5 | 5 | 3 | 4 | 5 |
| PDF/EPUB 生态 | 5 | **5** | 3 | 2 | 4 |
| AI 生态 | 5 | 5 | 5 | 3 | 2 |
| 分享导入 | **1** | 4 | 4 | 4 | 5 |
| 开发成本（单人） | 5 | 5 | 3 | 2 | 1 |
| 长期风险 | 3 | 4 | 4 | 4 | 5 |
| **合计** | 32 | **37** | 29 | 25 | 26 |

### 3.4 三个争论点的裁决（讨论中提出、后经调研证实）

1. **"iOS 推送是 Web 硬伤"** → 部分过时：16.4+ 安装到主屏的 PWA 有 Web Push；且此问题对 Capacitor 壳（真 App、原生 APNs）不成立。
2. **"RN 计时精度更好"** → **方向反了**：RN 的 setTimeout 同样在 JS 线程；每次闪词的路径（setState→reconciliation→Fabric commit）比 WebView 里 `el.textContent` 赋值更重；且一切渲染都被 vsync 量化（60/120Hz → 8.3/16.7ms），框架无法突破帧边界。
3. **"存储清理是硬伤"** → 对纯 PWA 成立（残余风险：iOS 版本更新历史事故），对壳不成立——结论是"用户数据不押 PWA，走壳"。
4. **"RN-Web 让 Web 端顺便有了"** → PDF.js/JSZip 需要 DOM，RN 原生侧仍要开 WebView 跑引擎 → 维护 RN UI + WebView 引擎孤岛 + RNW 构建三套路径；而 Capacitor 只有一套。RNW 的抽象层对长文阅读体验（文本选择/IME/排版细控）有折损。

### 3.5 行业案例（grounding）

- **微信读书**：官方技术博客记录 RN 大规模应用——RN 做阅读 App 可行，但那是"大团队 + 自建原生文本渲染"的打法
- **Legado**（阅读，47k stars）：纯 Kotlin；其 Flutter iOS 移植 2023-06 起停滞——阅读引擎的跨框架移植连大社区都未 sustain
- **Readwise Reader**：web-first 核心 + 各平台客户端，本地优先离线可用——与本方案同构
- Pocket 2025-07-08 关停（市场风险语境，非选型证据）

### 3.6 结论

**Web 引擎 + Capacitor 壳。** 纯 PWA 保留为零安装渠道但不承载数据。逃生舱：若 WKWebView 高 WPM 出现设备级卡顿（关注 WebKit rAF 节流条件，bug 173434），兜底是原生 CADisplayLink"闪字面"小插件——**仍在 Capacitor 体系内，最坏情况是加插件不是重写**。

---

## 4. 第三轮：前端框架与后端形态

### 4.1 约束传递：壳要求静态产物

Capacitor 官方要求 `webDir` 指向构建后的静态资产（含 `index.html`）；`server.url` 加载外部 URL 被官方文档明确标注 **"not intended for use in production"**。⇒ **任何"全栈框架进壳"都是死路**。

### 4.2 Next.js：静态导出砍掉的东西（官方清单）

`output: 'export'` 不支持：Server Actions、Proxy（middleware）、ISR、Rewrites/Redirects/Headers、Cookies、依赖 Request 的 Route Handlers、动态路由（无 generateStaticParams）、默认 loader 的图片优化、Draft Mode、Intercepting Routes。Next.js 自己的 SPA 指南的核心价值仍是 Server Components 流式渲染——在壳里毫无用处。**"全栈 Next"进壳即"半栈"。**

### 4.3 TanStack：拆开看

| | 定位 | 对本产品 |
|---|---|---|
| TanStack **Start**（1.168.46，2026-08-14） | 全栈 SSR 框架（文档至今仍标 "Release Candidate"） | ❌ 同样的壳冲突 |
| TanStack **Router**（1.170.29）+ **Query**（5.101.4） | 纯客户端库，官方有 Vite 安装指南与集成指南，近 30 天均活跃发版 | ✅ 官方文档原话：不需要 SSR 的应用"consider using TanStack Router alone" |

### 4.4 后端阶梯（按需生长）

| 阶段 | 触发需求 | 方案 | 关键出处 |
|---|---|---|---|
| **Stage 0** | 验证训练 UX（最大产品风险） | **零后端**：静态托管 + Dexie 本地书库 | — |
| **Stage 1** | AI 问答/摘要（藏 key） | **Hono 4.13.2 on Cloudflare Workers + Vercel AI SDK 7.0.66**——官方 cookbook 有现成配对示例 | ai-sdk.dev/cookbook/api-servers/hono |
| **Stage 2** | 账号/同步/云备份 | **Supabase 2.112.3**（deep-link 认证 + Postgres 元数据 + Storage）或自托管 **PocketBase v0.39.11** | supabase.com/docs（Native Mobile Deep Linking） |
| **Stage 3** | 完整产品 API | Hono 生长为产品 API（对标 Readwise 的 Django+Postgres 形态）或届时评估 agent-native | readwise.io/careers |

**Stage 1 的形态**：Hono 路由 → `streamText` → UI message stream 给 SPA。第一天就带按 IP/fingerprint 限流（Workers 原生 Rate Limiting Rules 或 KV 计数器），并支持 **BYOK**（用户自带 key——该模式下客户端可直连 provider，proxy 可绕过；计费风险与书内容隐私一起消）。

### 4.5 本地优先的存储政策（WebKit 官方数字）

| 渠道 | Origin 配额 | 7 天 ITP 清理 |
|---|---|---|
| Safari 浏览器 | 磁盘 60%（总 80%） | **适用**（弱渠道，仅零安装试用） |
| 主屏安装 PWA | 同浏览器级（60%/80%） | **明确豁免** |
| WKWebView（Capacitor 壳） | 磁盘 **15%**（总 20%；128GB 设备约 19GB） | **无官方文档适用于 WKWebView** |

⇒ **"书存本地 IndexedDB（Dexie 4.4.5），只同步元数据"在两条主渠道上都站得住**。工程动作：`navigator.storage.persist()` + 处理 `QuotaExceededError`。（来源：webkit.org/blog/14403/updates-to-storage-policy/、webkit.org/tracking-prevention/）

### 4.6 agent-native 作为后端（headless 模式核实）

- **API 面是真的**：`--headless` 脚手架生成无浏览器应用，每个 action 自动挂载 `POST /_agent-native/actions/<name>`，另有 MCP/A2A/agent-chat 端点；runtime 附带持久线程、skills、观察记忆、定时 jobs、observability、human-in-the-loop、审计日志
- **三个断点**：① 认证——bearer token 官方自注 "not browser auth"，外部前端的身份桥接需把 `createAgentNativeEmbeddedPlugin` 挂进**你自己的 host server**（等于后端还是你写）；② 文件——上传接口返回**公开 URL**，私有书文件不合适；③ 风险——0.159.1、无 LICENSE、Nitro beta 均未变
- **定位**：任何一个 Stage 的关键路径都不占。唯一生态位：产品重心真变成"带持久线程/技能/定时任务、可经 MCP 被 Claude/Cursor 调用的 agent"时，买它的 runtime 优于自建

---

## 5. 第四轮：补丁与最终架构

### 5.1 采纳的补丁（Day-0 义务，成本≈0）

1. **Schema 按可同步设计**：所有 Dexie 表——uuid 主键（**用 v7** 时间有序，索引局部性优于 v4）、`updated_at`、软删除 tombstone、预留 `user_id`（前期置空）。只设计 schema，不写同步代码。
2. **Stage 1 proxy 从第一天带计量**：限流 + BYOK（阅读类工具用户对 BYOK 接受度高，可当卖点）。
3. **训练提醒不等后端**：进壳后用 `@capacitor/local-notifications` 本地通知即可兑现"训练闭环"。

**Stage 3 修正**：届时候选为 **Hono 或 agent-native**——若 Agent 需求被市场验证且确需多步编排/记忆/后台任务，agent-native 是主场（Nitro 系与 Hono 同生态位，Hono 可跑在 Nitro 上，迁移不换世界观）；其成熟度风险在时间线上被消化。

### 5.2 最终架构

```
引擎本体: Vite + React + TanStack Query/Router + Dexie（本地优先）
  ├── Stage 0  零后端 — 验证书籍解析 + RSVP 训练 UX（最大风险）
  ├── Stage 1  Cloudflare Workers 单 proxy — 藏 key + 限流 + BYOK
  ├── Stage 2  Supabase 同步 — schema 从 Day 0 按可同步设计兜底
  └── Stage 3  Hono 或 agent-native — 按届时 Agent 复杂度决定
壳: 响应式 → PWA（零安装渠道，不承载数据）→ Capacitor
    （本地通知提前兑现训练提醒）
```

### 5.3 Revisit 触发条件（什么信号出现时重开对应决策）

| 重开项 | 触发条件 |
|---|---|
| agent-native 升回候选 | Agent 需求经市场验证且涉及多步编排/记忆/后台任务；版本 ≥1.0；LICENSE 文件落地。注意已核实摩擦：身份桥接需自托管其 plugin + bearer token，文件走公开 URL |
| RN/Flutter 重开 | 深度原生交互（系统选词、Widget、Watch）成为核心卖点——属产品方向变更 |
| 全栈框架重开 | 出现需要 SEO 的公开内容面（书评社区、公开分享页） |

### 5.4 逃生舱清单（最坏情况均为增量，非重写）

- WKWebView 高 WPM 卡顿 → 原生 CADisplayLink 闪字插件（仍在 Capacitor 内）
- 任一后端阶段不满意 → 前端解耦，后端整体可替换
- Supabase 不合用 → PocketBase 自托管同形态替换

---

## 6. 风险登记册

| 风险 | 等级 | 缓解 |
|---|---|---|
| WKWebView rAF 节流条件（WebKit bug 173434，后台/低电/高负载） | 低（前台训练不受影响） | visibilitychange 暂停/恢复；兜底原生闪字插件 |
| Supabase OAuth 在 WKWebView 的 PKCE 坑 | 中（**仅社区文档，无官方保证**） | Stage 2 开工前安排半天 spike 验证 deep-link 流；不行则 PocketBase |
| iOS Share Extension 原生工作量 | 低（有界） | capawesome/Cap-go 插件 + 几百行 Swift |
| WKWebView 15% 磁盘配额 | 低（≈19GB/128GB 设备） | 书文件本地、只同步元数据；监控 `StorageManager.estimate()` |
| Safari 标签页渠道 7 天 ITP 清理 | 低（定位为零安装试用） | 引导安装主屏/壳 |

---

## 7. 行动计划

**Stage 0（下一步）**：Vite + React + TanStack Router/Query 脚手架 → 移植 prototype 引擎（PDF.js/JSZip 解析 + 三训练器 + variant C UI）→ Dexie 建表（按 Day-0 义务）→ 用真书验证训练 UX。全程零后端。

---

## 附录 A：版本快照（2026-08-17 核实）

| 包/项目 | 版本 | 状态 |
|---|---|---|
| Capacitor (`@capacitor/core`) | 8.5.0（Cap 8 发布于 2025-12-09） | 活跃（16.3k stars） |
| TanStack Router / Query / Start | 1.170.29 / 5.101.4 / 1.168.46 | Router/Query 稳定活跃；Start 文档仍标 RC |
| Hono | 4.13.2（2026-08-13） | 活跃 |
| Vercel AI SDK (`ai`) | 7.0.66（2026-08-14） | 活跃 |
| Dexie | 4.4.5（2026-08-14） | 活跃 |
| Supabase JS / PocketBase | 2.112.3 / v0.39.11 | 活跃 |
| agent-native (`@agent-native/core`) | 0.159.1（首发 2026-03-12） | pre-1.0，无 LICENSE 文件，Nitro beta |
| assistant-ui | 11.7k stars，当日有推送 | 活跃 |

## 附录 B：关键来源索引

**Capacitor / 壳约束**：capacitorjs.com/docs/config（server.url 非生产）· capacitorjs.com/docs/getting-started（webDir）· capacitorjs.com/docs/guides/deep-links · capawesome.io/docs/sdks/capacitor/share-target/
**Next.js**：nextjs.org/docs/app/guides/static-exports · nextjs.org/docs/app/guides/single-page-applications
**TanStack**：tanstack.com/start/latest/docs/framework/react/overview（RC 标注 + Router-alone 建议）· tanstack.com/router/latest/docs/framework/react/installation-with-vite
**WebKit 存储/分享**：webkit.org/blog/14403/updates-to-storage-policy/（15%/60% 配额）· webkit.org/tracking-prevention/（7 天 ITP + 主屏豁免）· bugs.webkit.org/show_bug.cgi?id=194593（iOS 无 Web Share Target）· bugs.webkit.org/show_bug.cgi?id=173434（rAF 节流）
**RN 时序/CJK**：reactnative.dev/docs/performance · github.com/facebook/react-native/issues/30332、#50859 · docs.swmansion.com/react-native-reanimated（worklet 不能更新 React state）
**Flutter**：docs.flutter.dev/perf/impeller · pub.dev/packages/epubx（2023-06 停更）
**AI SDK 配对**：ai-sdk.dev/cookbook/api-servers/hono · ai-sdk.dev/docs/getting-started/expo
**agent-native**：github.com/BuilderIO/agent-native（README、AGENTS.md、packages/core/package.json、docs/content/*.mdx、plans/headless-mode/plan.mdx）· agent-native.com/docs/* · registry.npmjs.org/@agent-native/core
**行业案例**：tech.weread.qq.com（微信读书 RN）· github.com/gedoor/legado + LegadoFlutter · news.ycombinator.com/item?id=32847655（Readwise Reader）· readwise.io/careers（Django+Postgres）
