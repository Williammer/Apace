# Teaching Notes

## 用户画像与偏好
- 资深开发者,读代码 / 英文术语无障碍;不需要入门级铺垫
- 强烈偏好案例驱动:所有教学内容必须用 Apace 真实数据(报告在 `reports/mutation/mutation.html`,JSON 在 `reports/mutation/mutation.json`)
- 教学语言中文,术语保留英文(mutant / killed / survived 原样)
- 用户全局 CLAUDE.md:每次回复结尾要 🚀 句

## 工作区事实
- `Apace/assets/` 是**应用自己的品牌资源**(og-image、logo),不是教学工作区组件 —— 教学组件放 `assets/teach/`,别撞名
- 本工作区文件落在 Apace 仓库根目录(MISSION.md / lessons/ / reference/ 等),是否提交 git 由用户定,别自作主张加 .gitignore
- 首轮基线(2026-09-13):1187 mutants,killed 172 / timeout 6 / survived 74 / no-cov 935;units.ts 75% covered、session.ts 70%、cfg.ts 0%
- 已实证的两个案例(可反复用作教学素材):
  - `blockify` 删 `filter(Boolean)` 全绿 —— 干净输入下 split 不产生空段(缺输入类)
  - `toUnits` L13 `latin: true`→`false` 全绿 —— Unit.latin 字段零断言(弱断言类)

## 课程地图(随进度修订)
- L1 ✓ 心智模型:coverage vs mutation、生命周期、两个分数、幸存者分诊四分类
- 番外 ✓ fallow 结构分析(lessons/0002):全仓图 vs 逐文件、hotspot 公式、ratchet;**是 mission 相邻插入**(用户主动点题),定位为 L5 的优先级输入——L5 从 fallow untested risk 清单出发,h.ts(pri 30.7 / effort low)是第一目标
- L2 手术课:亲手杀 units.ts 的 35 个幸存者(精确断言 / 边界构造)
- L3 状态机测试:session.ts + vi.useFakeTimers + subscribe 收集器
- L4 等价变异与分数治理:disable 注释、何时不追分、score 作为 CI 门槛
- L5 无覆盖补测策略:quiz/theme/analysis 纯函数 → import/epub/pdf 集成层

## 工作区杂记
- impeccable hook 曾对教学工作区报 design-system-font(Charter 衬线栈)——已按最窄化 ignore-value 持久化到 .impeccable/config.json:教学文档不是应用 UI,不归 DESIGN.md 管;若用户不认可此判断,删掉该 ignoreValues 条目即可
- 同类处置(0002 课,tight-leading / side-tab):前者误报(body 1.75,1.3 仅在单行 h1),后者是 .case 卡片的既有约定;均已窄化 ignore。注意:ignore 挂在单课文件上,**0003 起还会重复报**——若确认教学工作区整体豁免,需要用户点头后一次性提级
