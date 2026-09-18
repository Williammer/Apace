# @apace/ds — Apace Design System

Apace 的设计系统子包：token 底盘（六主题族 × 明暗 + 控件样式族）与基础控件，配 Storybook 展示与调试。

## 结构

```
src/
  tokens.css            # 从应用 index.css 抽取的 token 底盘：:root 变量、[data-thm][data-mode] 六族两态、控件样式族
  components/           # 全部 UI 组件的单一来源（SoT）：TopBar/Rail/Quiz/SessionStats/UndoToast、
                        # Button/PrimaryButton/Field/Select/Slider/CheckRow/ModeCard/StarRating/StepRow/Hint、
                        # Dialog/Menu/Popover/Tooltip、useScrollLit
  components.css        # 组件样式 SoT：应用侧不再保留组件样式副本
  lib/                  # theme/fonts/quiz/analysis 的自包含副本（随行依赖）
  stories/              # Storybook 故事（右上工具栏切换主题族 × 明暗）
```

## 使用

```bash
# 应用消费（仓库根，pnpm workspace 已链接 @apace/ds -> design-system）
pnpm install            # 根 workspace 一次装齐；应用 main.tsx 在 index.css 之后引入本包 components.css

# 本包开发
cd design-system
pnpm storybook          # http://localhost:6006
pnpm build              # 产出 storybook-static/
pnpm test               # 单测（vitest + RTL，jsdom）
pnpm test:coverage      # 覆盖率阈值门槛 90/85/95/90
```

## 质量覆盖

组件层由四家工具共同覆盖：**vitest+RTL 单测**（含 a11y 断言与交互行为，阈值门禁）、**Storybook play 测试**（浏览器环境交互）、**oxlint**（根 lint 扫描 DS，hooks/a11y/TS 规则）、**fallow**（死代码/重复/健康，stories 与 tests 计为入口）、**prettier**（DS 已纳入根格式检查）。

## 边界与归属（2026-09-16 迁移完成后）

- **DS 即 SoT**：应用 `src/components/` 已删除，路由从 `@apace/ds` 导入；路由解耦组件以 props 注入（TopBar 的 `path`/`onNavigate`、Rail 的 `onHome`、SessionStats 的 `onAllRecords`），应用侧路由胶水在 `src/chrome.tsx`。
- **样式归属**：组件样式只在 `components.css`；应用 `index.css` 保留页面级样式与 token（两处 token 同源维护，tokens.css 面向 Storybook 独立运行）。
- **主题双实例**：应用 `lib/theme.ts`（启动应用 + 会话记录读取）与 DS `lib/theme.ts`（TopBar 交互）写同一 localStorage 键与 DOM data 属性；main.tsx 是唯一启动施加者。
- **Base UI**：交互原语用 headless 的 `@base-ui/react`（样式全部走 DS css/token，不引入样式库——AGENTS.md 的零 UI/样式依赖决策不受影响）。
