---
title: 产品形态与技术栈
labels: [wayfinder:grilling]
status: closed
closed: 2026-08-17
blocked-by: []
---

## Question

v1 采用什么产品形态与技术栈？

## Resolution

（2026-08-17，用户指向既有调研 + 第一性原理复核）**Vite + React + TanStack Router/Query + Dexie 本地优先；壳：响应式 → PWA（零安装渠道，不承载数据）→ Capacitor 8；后端分阶段生长（Stage 0 零后端 → Cloudflare Workers 代理 → Supabase 同步 → Hono/agent-native）。**

依据：[stack-selection-report](../../research/stack-selection-report.md)。

批判性复核结论：决策链（引擎复用→Web 运行时；壳要求静态产物→全栈框架出局）成立，每环有一手出处。但发现一处自我矛盾与两个缺口，补三条 Day-0 实现义务——

1. **训练舞台是 React 的命令式逃生舱**：报告用"el.textContent 直写比 RN reconciliation 轻"论证 WebView，但选定架构里每次闪词若走 React state → reconcile → commit，恰好坐回报告自己批评的重路径（1500+ WPM 即 ≤40ms/词）。RSVP/行组/涂黑的每 tick 更新必须 ref 直写 DOM，React 只渲染 chrome。
2. **进度以单位偏移表示**，不是 step index（详见 [数据模型定稿](04-data-model-dexie-schema.md)）。
3. **原型按 spec 重写移植**，不搬代码；不迁移 localStorage 数据（无真实用户，零收益）。

重开条件：报告 §5.3（agent-native ≥1.0 且 LICENSE 落地；深度原生交互成为核心卖点；出现需要 SEO 的公开内容面）。
