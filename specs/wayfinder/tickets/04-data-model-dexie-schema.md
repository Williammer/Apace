---
title: 数据模型定稿
labels: [wayfinder:grilling]
status: closed
closed: 2026-08-17
blocked-by: [产品形态与技术栈, 阅读记录语义]
---

## Question

Dexie 建哪些表？"每书进度"怎么表示才能跨模式/跨配置稳定？

## Resolution

（2026-08-17，由前两条决策推导后定稿——如有异议可重开）

**三张表，全部带 Day-0 同步就绪字段（uuid v7 主键、updated_at、软删除 deleted_at、user_id 可空）：**

- `books` — id, title, text, cjk, created_at, updated_at, deleted_at, user_id
- `sessions` — id, book_id(索引), mode, wpm, units, duration_ms, rating, started_at, updated_at, deleted_at, user_id
- `progress` — id, book_id(唯一索引), unit_offset, updated_at, deleted_at, user_id

**关键决策——进度 = 单位偏移（unit offset），不是 step index。**
第一性原理：step index 依赖 mode 与 chunk/perLine/lines 等配置，改一次配置行号全体漂移；单位偏移（已读 unit 数）是模式与配置无关的不变量，经各模式的前缀和数组可映射回任意 step 空间。这是"今日继续"跨配置续读成立的前提。

训练配置（wpm/chunk/字号等）为设备本地偏好，存 `settings` 键值表（或 localStorage），不入同步面。
