# Pending items: apace

## Pending items

| ID    | Question / gap                                                                                                              | Affected scope                              | State / owner / unblock condition / eligibility                        |
| ----- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| C-001 | 「今日继续」无进行中书时的空态与交互（PRODUCT.md 明确未决项）；当前 observed 为无处方卡（cp-001）                           | F-005 / J-002 空库分支 / TC-005 前置        | Open / owner 用户 / 给出空态期望行为后补 Case；Blocked（空态期望未决） |
| C-002 | 进入训练是否默认跳到上次位置（续读锚点语义；observed：默认范围起点锚定当前进度章节，cont 参数未见消费）                     | TC-005 / J-002 resume 分支                  | Open / owner 用户 / 确认期望语义后收紧 TC-005 O-2 断言                 |
| C-003 | Reader 书末锚点产生 `from=20&to=20` 退化范围，Train 回退章节默认范围（F-obs-1）——期望行为是禁用移交、钳制范围还是维持现状？ | TC-008 / J-003 范围移交                     | Open / owner 用户 / 得出 Decision 后补边界 Case 或在 TC-008 增加断言   |
| C-004 | 缺小体积 PDF / EPUB 样书文件——两格式的 TOC 检测（EPUB nav / PDF outline）与解析导入无法取证                                 | Gap G-1 / J-001 PDF·EPUB 分支 / TC-001 变体 | Open / owner 用户提供样书 / 文件就位后补导入 Case；Blocked（数据缺失） |
| C-005 | 快进未读是否确实「不生成记录」（TC-003 Oracle 依据 S1 诚实统计原则 + S3 observed 分支）——请确认业务语义                     | TC-003 / F-003                              | Open / owner 用户 / 确认后 Oracle 定稿或改写                           |
| C-006 | 暗色主题下的训练/伴读端到端未取证（会话记录含 ☾ 维度）                                                                      | Gap G-3 / J-002 暗色分支                    | Open / owner Agent（Gen 或维护轮补一次暗色训练取证）                   |
| C-007 | Gen 前需确认 authoring convention：POM 默认（`assets/convention.md`）还是沿用 `tests/ui/example.spec.ts` 扁平风格           | Gen 全部 Case                               | Open / owner 用户（Gen 启动时问询）/ 确认后记入 Quality Review         |
| C-008 | 大书（长篇 PDF/EPUB）解析性能与渐进加载（PRODUCT.md 明确未决）——E2E 暂无法定义可断言的性能边界                              | Coverage 未知交互项                         | Open / owner 用户 / 性能边界定义后评估是否入 E2E                       |
| C-009 | 阅读记录管理（/manage，F-006/TC-014/TC-005 关联）超出四区选择的延伸覆盖——Scope In 已声明解释，请确认或裁剪                  | Scope 分母 / F-006 / J-004 / TC-005         | Open / owner 用户 / 交接时确认；不确认则按现状（纳入）保留             |
