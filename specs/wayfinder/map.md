---
title: 速读训练应用 v1 — 从原型到可开工
labels: [wayfinder:map]
status: complete
created: 2026-08-17
---

## Destination

原型（prototype/index.html，变体 C）已验证。本图把 v1 开工前的全部产品与技术决策走完，产出可直接执行的实现方案（`plan/stage0-implementation.md`）。图上无未决工单即到达。

## Notes

- 领域：速读训练（RSVP / 行组闪视 / 整段涂黑），用户自选 PDF/EPUB/TXT，浏览器本地解析。
- 技术栈不再重开：依据 `research/stack-selection-report.md`（四轮选型，一手出处）；RN/Flutter/全栈框架/agent-native 的重开触发条件记录在报告 §5.3。
- 原型 = spec：移植时重写，不搬代码；原型已修复的行为（全角标点单位化、行组整组切换、涂黑整页常驻）必须保留。

## Decisions so far

- [产品形态与技术栈](tickets/01-product-form-and-stack.md) — Vite + React + TanStack Router/Query + Dexie 本地优先，Capacitor 壳分阶段引入；批判性复核追加三条 Day-0 实现义务
- [每日安排 v1 形态](tickets/02-daily-plan-v1.md) — 仅"今日继续"卡片，无推荐引擎
- [阅读记录语义](tickets/03-reading-record-semantics.md) — 会话历史 + 每书进度
- [数据模型定稿](tickets/04-data-model-dexie-schema.md) — books/sessions/progress 三表，进度以单位偏移表示，Day-0 同步就绪字段
- [训练模式与参数面冻结](tickets/05-mode-set-freeze.md) — v1 冻结现有三模式与参数面，不加新模式

## Not yet specified

- "今日继续"卡片的空态与交互细节（无进行中书时显示什么）
- 续读交互：进入训练是否默认跳到上次位置
- 大书（长篇 PDF/EPUB）解析性能与渐进加载细节
- Capacitor 壳引入时点与本地通知触发条件

## Out of scope

- AI 能力（每日推荐引擎、问答、摘要）— v1.5+，届时另开新图；v1 的"今日继续"卡片为其留扩展位（选择变体 C 的动因）
- 辅助训练（视幅扩展、横向移动、Schulte 表）— 模式冻结决策明确排除
- 复述辅助/理解度测验 — v1 仅保留星级回忆评分
- jiyili 其它模块（记忆训练、编码熟悉等）
- 多设备同步/账号 — Stage 2 范畴，不在本图
- localStorage→Dexie 数据迁移 — 无真实用户，明确不迁移
