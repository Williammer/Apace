# Mission: Mutation Testing(以 Apace 为训练场)

## Why
Apace(速读训练应用)已接入 Stryker + Vitest:首轮 1187 个变异体,74 个存活、935 个无覆盖。目标是把 mutation testing 从"跑得起来的工具"变成"自己会用的手艺"——能读懂报告、给幸存者归因、亲手修复,并最终有能力设计 Apace 的整体测试质量体系。

## Success looks like
- 拿到任意一个存活 mutant,能在 1 分钟内归因(弱断言 / 缺输入 / 等价变异 / 被掩盖)并说出修法
- 亲手把 units.ts 的 covered score 从 75% 提到 90%+、session.ts 从 70% 提到 85%+,且知道每一分是怎么来的
- 能向别人讲清楚 Stryker 的实现管线(AST → 插桩 → perTest 覆盖 → 测试选择),以及为什么 10 秒能跑完 1187 个变异体
- 能为无覆盖模块(quiz / epub / pdf)设计第一批测试,并知道哪些模块不值得追分

## Constraints
- 单次学习 ≤ 30 分钟的课程粒度(碎片化时间)
- 主机内存紧张:课程不要求同时跑 dev server + stryker
- 教学语言中文,技术术语保留英文

## Out of scope
- 覆盖率工具 / property-based testing / fuzzing 的横向对比
- 其他语言的 mutation 工具(PIT、Stryker.NET 只作概念参照)
