# Is shadcn/ui a replacement or a supplement for Apace's hand-crafted component system (zero UI deps + token chassis + design-system subpackage)?

Date: 2026-09-15
Question (from user): "shadcn/ui 对 Apace 的自研组件体系（零 UI 依赖 + token 底盘 + design-system 子包）是替代还是补充？" (researched against primary sources: the shadcn-ui/ui repo and source tree, ui.shadcn.com docs, the npm registry, and the GitHub API, all read 2026-09-15)

## TL;DR

Evidence assembled, verdict pending. Factually: shadcn/ui in 2026-09 is still a **copy-paste registry, not a library** — the CLI writes component *source* into your repo and you own it — now on Tailwind v4, React 19, and a three-way primitive base model (Radix / Base UI / React Aria), with theming done exactly the way Apace does it in spirit (CSS custom properties in `:root`/`.dark`) but delivered through Tailwind (`@theme inline` → `bg-*`/`text-*` utilities). Tailwind is a hard prerequisite at install time; there is no CJK typography posture to speak of. The theming philosophy rhymes with Apace's token chassis; the delivery mechanism and default values do not.

## What shadcn/ui is in 2026-09 (primary sources)

**Maturity and velocity (GitHub API, 2026-09-15).** 123,833 stars (created 2023-01-04), 10,175 forks, 1,847 open issues, MIT, docs at ui.shadcn.com. Last push 2026-09-12; 100 commits in the visible last-100 window spanning Aug 6 – Sep 12 (65 in August, 35 in September) — active daily development. The repo itself now carries agent-era tooling directories (`.claude/`, `.cursor-plugin/`, `skills/`).

**Architecture: registry + CLI, not a package.** You run `npx shadcn init` / `npx shadcn add <component>`; the CLI (`shadcn` on npm — **v4.21.0, 301 published versions, 7.3M weekly / 33.7M monthly downloads** per the npm API) copies the component's `.tsx` source into `src/components/ui/` in your project and installs its declared npm dependencies. `components.json` in your repo records style, RSC, css path, baseColor, aliases. Components are plain functions over primitives with `data-slot` attributes; the button is ~70 lines you then own outright (`apps/v4/registry/new-york-v4/ui/button.tsx`).

**2026 shift: three primitive "bases."** The registry now ships the same component layer on three headless foundations, registered as `registry:style` items in `apps/v4/registry/bases.ts`:

| Base | npm dependency | Notes |
|---|---|---|
| `radix` | `radix-ui` (unified package) | The default; dialog/select/tabs etc. use `import { Dialog as DialogPrimitive } from "radix-ui"` |
| `base` | `@base-ui/react` | Combobox in the default set already imports from `@base-ui/react`; apps pin `@base-ui/react 1.6.0` |
| `aria` | `react-aria-components` | Full alternative registry tree under `apps/v4/registry/bases/aria/` |

The docs app also depends on `@internationalized/date` (react-aria's i18n date infrastructure) for the calendar.

**shadcn now ships its own primitives.** `packages/react` publishes `@shadcn/react` v0.3.1, "Unstyled components for React," peer `react >=19`, currently exporting only `message-scroller` and `questionnaire` — AI/chat-era components (the default set's `message-scroller.tsx` lists `@shadcn/react` as its dependency in `_registry.ts`).

**Stack requirements (source: apps/v4/package.json, ui.shadcn.com/docs/installation/vite, docs/theming).**

- **Tailwind CSS v4.3** (`tailwindcss ^4.3.0`, `@tailwindcss/vite` or `@tailwindcss/postcss`). The Vite install path's first manual step is replacing `src/index.css` with `@import "tailwindcss";` and adding the `tailwindcss()` Vite plugin — Tailwind is not optional.
- **React 19** (docs app on `react 19.2.3`; `@shadcn/react` peers `>=19`).
- Vite is a first-class documented install (Vite + React + TS template, `tsconfig` `@/*` paths, `components.json`); the docs site itself is Next 16.
- New in the default theme scaffold: `@import "shadcn/tailwind.css";` — the CLI package itself now ships a Tailwind preset layer.

**Theming model (ui.shadcn.com/docs/theming, `apps/v4/registry/themes.ts`).** "We use and recommend CSS variables for theming." Concretely:

- Semantic surface/foreground **pairs** (`--background`/`--foreground`, `--primary`/`--primary-foreground`, `--muted`, `--accent`, `--destructive`, `--border`, `--ring`, chart-1..5, a `--sidebar-*` family) defined under `:root` and overridden under `.dark` — dark mode is a class override of the same tokens.
- Colors are **oklch**; radius is one `--radius` token expanded into a scale by `calc()` in `@theme inline`.
- The Tailwind bridge: `@theme inline { --color-primary: var(--primary); … }` makes `bg-primary`/`text-primary-foreground` utilities. Adding a token = define it in `:root`/`.dark` + expose via `@theme inline`.
- Escape hatch: `tailwind.cssVariables: false` bakes colors into utilities instead (`bg-zinc-950 dark:bg-white`) — "an installation-time choice."
- Base colors: Neutral, Stone, Zinc, Mauve, Olive, Mist, Taupe. The neutral default is pure white `oklch(1 0 0)` background / near-black `oklch(0.145 0 0)` foreground.

**Component inventory and per-component dependency shape.** 62 UI components in `new-york-v4` (accordion → tooltip, plus 2026-era additions: `bubble`, `marker`, `kbd`, `item`, `input-group`, `field`, `attachment`, `direction`). Per-component npm deps from `_registry.ts`:

- Pure-styling components (card, alert, badge): **no npm deps** — just the `cn` utility (the `cn` package, tailwind-merge-based) and often `class-variance-authority`.
- Interactive components: `radix-ui` (button, dialog, select, tabs, tooltip, … — button pulls radix solely for `Slot`/`asChild`).
- Heavier ones bring their own libraries: calendar → `react-day-picker@latest` + `date-fns`; carousel → `embla-carousel-react`; chart → `recharts@3.8.0` + `lucide-react`; command → `cmdk`; drawer → `vaul`; form → `react-hook-form` + `zod` + `@hookform/resolvers`; input-otp → `input-otp`; resizable → `react-resizable-panels@^4`; sidebar → radix + cva + lucide + 8 registry-internal deps; sonner → `sonner` + `next-themes`; combobox → `@base-ui/react`.
- Registry-internal `registryDependencies` chain components (alert-dialog → button; button-group → button + separator).

So the real floor for a minimal install is: `tailwindcss` + `cn` (+ `class-variance-authority` for anything with variants, + `radix-ui` for nearly everything interactive) — copy-paste keeps bundle share tree-shakeable since the source lives in your repo, but the utility-class vocabulary is not separable from it.

**CJK / i18n posture.** The curated font registry (`apps/v4/lib/font-definitions.ts`) lists 26 families — Geist, Inter, Noto Sans, Noto Serif, Roboto, Manrope, Space Grotesk, IBM Plex Sans, JetBrains Mono, Geist Mono, Playfair Display, EB Garamond, Instrument Serif, etc. — **all Latin** (Noto Sans/Serif appear in their Latin variable subsets; no SC/TC/JP subsets, no serif CJK face, nothing Kaiti-like). The i18n story in the docs is RTL: a `--rtl` flag in the shadcn/create preset builder and a `direction.tsx` component. No CJK typography guidance (theming covers tokens, dark mode, radius, fonts-as-Latin-registry).

## Facts that bear on Apace fit

1. **The theming philosophy overlaps; the delivery doesn't.** shadcn 2026 = CSS custom properties in `:root`/`.dark` with paired semantic tokens, exactly Apace's species of chassis (Apace: `html[data-thm][data-mode]` blocks, 6 families × light/dark, paired tokens). But shadcn's tokens exist to be consumed *through Tailwind utilities* (`@theme inline` → `bg-primary`); Apace's are consumed through hand-written semantic CSS classes in index.css. Same idea, incompatible consumption layer.
2. **Tailwind is mandatory.** Install step one on Vite is `@import "tailwindcss";` + `@tailwindcss/vite`. Every component body is dense utility strings (`"inline-flex shrink-0 items-center … focus-visible:ring-[3px] …"` — button.tsx). Using the components without Tailwind means rewriting every className by hand, i.e., not using shadcn/ui. Apace's standing doctrine is zero UI/styling dependencies and one index.css.
3. **"Zero UI deps" breaks on day one, though minimally.** Even a pure card brings `cn`; a button brings `cn` + `cva` + `radix-ui`. That is far lighter than a component library (source is yours, tree-shaking trivial), but it is a nonzero dependency footprint where Apace currently has none — and Apace is bundle-sensitive (just cut 46MB of fonts) and local-first.
4. **Defaults contradict Apace's doctrine at the value level.** The neutral base theme is pure white `oklch(1 0 0)` on near-black `oklch(0.145 0 0)` — exactly the "Tinted Paper" (no pure black/white) rule Apace holds. Nothing in the token *mechanism* prevents overriding (that's the point of CSS vars), but every default value and the `<5%` accent posture would be Apace's to re-derive across 6 theme families; shadcn ships exactly one light + one dark palette per base color.
5. **CJK-first typography has no counterpart.** No CJK font in the registry, no Kaiti-class serif identity, mono stacks are JetBrains/Geist (Apace's is CJK-tailed with tabular numerals). Apace's typographic identity would live entirely outside shadcn's system — every component's `font-*`/`text-*` defaults would be overridden or stripped.
6. **RSVP stage: orthogonal.** The timing-critical 50–200ms/word, ref-written, no-rerender-per-tick stage cannot use any of these components (they are ordinary React-re-render components). shadcn/ui could only ever serve app chrome (settings, dialogs, tables) — the part Apace has already hand-built and just extracted as a design-system subpackage with Storybook.
7. **Accessibility is the strongest "supplement" candidate.** Radix / Base UI / React Aria give correct focus management, ARIA wiring, keyboard nav for menus/dialogs/selects/comboboxes — hard-to-get-right behavior a solo dev otherwise hand-builds. (Lint-level a11y is already covered in Apace by react-doctor's 13 a11y rules; runtime behavior is a different layer.)
8. **Ecosystem gravity is real and current.** 7.3M weekly CLI downloads, 123.8k stars, daily commits, three primitive bases to choose from, `@shadcn/react` emerging for headless building blocks. Whatever Apace does, the registry format and copy-paste model are the industry's current center of mass for agent-era UI work.

## Evidence FOR adopting (fully or partially)

- Copy-paste ownership matches Apace's "hand-crafted, own the code" instinct better than any npm component library: no runtime lock-in, fork-in-place, trivial tree-shaking.
- Theming is CSS custom properties with paired light/dark semantic tokens — a direct conceptual descendant of what Apace already built; migrating Apace's *values* into that shape is mechanically plausible.
- React 19 + Vite is a documented, first-class path; TS strictness of the generated components is good (typed props via `React.ComponentProps<>`, `VariantProps`).
- Battle-tested accessible primitives (Radix/Base UI/Aria) would replace hand-rolled dialog/menu/select behavior in settings-type chrome — high correctness per byte spent.
- Multi-base model lets a project take Radix for some components and Base UI for others; nothing forces a monolithic swap.
- The eval-proven agent workflow around the ecosystem (`@shadcn/lint` + registry) suggests a future where agents can safely mutate a design system — the same problem Apace's subpackage extraction is aimed at.

## Evidence AGAINST adopting

- Tailwind is a hard prerequisite; Apace has no Tailwind, a standing zero-styling-deps doctrine, and one index.css. Adopting shadcn/ui means adopting Tailwind — the single largest dependency decision in the project — to receive components whose styling Apace would override almost everywhere anyway.
- The theming overlap is philosophical, not mechanical: shadcn's 4 base-color palettes × 1 dark override vs Apace's 6 families × light/dark with Tinted Paper values — every token value, the accent doctrine, and the utility-class consumption layer differ.
- CJK-first typography (Kaiti identity, CJK-tailed mono tabular numerals) has zero support in fonts, docs, or component defaults; Apace's typographic identity is precisely the part shadcn/ui cannot supply.
- Apace already did the job shadcn/ui does: a documented token chassis (DESIGN.md + `.impeccable/design.json`), semantic-class components, and a freshly extracted design-system subpackage (tokens.css + StepRow/Hint/useScrollLit + Storybook). The replacement cost is real; the increment is accessible chrome primitives.
- Per-component dependency floor (`cn` + `cva` + `radix-ui`, more for calendar/chart/form) conflicts with zero-UI-deps and bundle sensitivity — small, but nonzero and permanent.
- The RSVP core — the part of Apace with real UI difficulty — is untouched by anything shadcn offers (React re-render components; Apace needs ref-written DOM).
- Sidebar/sonner-style defaults even drag Next-isms along (`next-themes` in sonner's deps), a smell for a Vite-local-first app.

## Sources

- Repo: https://github.com/shadcn-ui/ui — root layout; `apps/v4/package.json`; `apps/v4/registry/new-york-v4/ui/` (62 components, `button.tsx`, `dialog.tsx`, `select.tsx`, `tabs.tsx`, `combobox.tsx`, `_registry.ts`); `apps/v4/registry/bases.ts`; `apps/v4/registry/bases/{radix,base,aria}`; `apps/v4/registry/themes.ts`; `apps/v4/lib/font-definitions.ts`; `packages/react/package.json` (`@shadcn/react` v0.3.1)
- Docs: https://ui.shadcn.com/docs/theming ; https://ui.shadcn.com/docs/installation/vite (fetched 2026-09-15)
- GitHub API: repo metadata (stars/forks/issues/created/pushed; commit dates), contents listings
- npm registry/API: `shadcn` v4.21.0 (301 versions, 7,307,607 weekly / 33,724,032 monthly downloads); `@shadcn/react` v0.3.1
- Local context: `specs/research/apace-for-ponytail.md` (token chassis, 6 theme families, zero UI deps, DESIGN.md doctrine)

## 双向钢人论证与裁决（main session, 2026-09-15）

**正方钢人（引入的最强论证）**：a11y 深度是硬通货——62 个组件立于 Radix/Base UI/React Aria 三家身经百战的无头原语之上，dialog 的焦点圈闭、combobox 的键盘语义、menu 的 ESC/aria 处理，是单人开发者反复重造必翻车的轮子；Apace 的主题选择器、章节下拉将来要做强交互时都会撞上这堵墙。规模即证据：CLI 周下载 730 万，是 2026 年事实上的行业标准——而 Apace 的工作模式恰是"单人 + AI 代理"，代理对 shadcn 的熟练度是真实的生产力乘数（本会话反证：代理面对自研系统时写出了脱离规范的控件）。且它是 copy-paste 注册表而非依赖——源码落入仓库、归你所有，"零 UI 依赖"教义在字面上并不被打破。

**反方钢人（拒绝的最强论证）**：哲学同源、载体对立。主题哲学确实同种（CSS 变量、语义对、radius 阶），但消费通道只有一条：`@theme inline` → `bg-*` 工具类，**Tailwind 是安装第一步的硬前置**。接入 = 用一条 Tailwind 管线置换 2492 行、147 个 token 声明的 CJK-first 手工底盘（六族两态、Tinted Paper、发丝线教义、150% 缩放机制、字体分片加载）——而默认值在教义层面即冲突（纯白/近黑底、26 款字体全拉丁、无楷体、无禁则姿势）。成本收益错位到荒谬：Apace 31 个源文件、17 个组件、**当前不存在任何"组件数量痛"**，接入是把最高的集成成本付在最低的需求时点；design-system 子包与 Storybook 昨日刚落地，引入第二套组件基质等于制造双真源。红线三明令禁止重组件抽象靠近训练舞台。用钢人正方自己的话反诘：copy-patch 的源码"归你所有"，但接过来的是 Tailwind 习语写成的皮肤——你要么保留习语（底盘被殖民），要么逐行重写（那 copy 何益）。

**裁决：不替代；仅按需单点补充无头原语。** 底盘永远是 Apace 的。当某个复杂交互原语的真实需求出现（dialog 焦点管理、menu 键盘语义、combobox），**以无头形态单点引入**（`radix-ui` / `@base-ui/react` 直接依赖，或观察 `@shadcn/react`），用 Apace tokens 上皮——绝不引入 Tailwind 投递层，不整栈迁移。近期候选：主题选择器 popover、章节选择若升级为 combobox。**重开触发**：a11y 审计在自研控件上实质失败；或代理生产力被自研系统可测地拖累（届时先试 design-system 的 Storybook 教学，再谈原语）。

## Addendum 2026-09-15: re-examined against the stated long-term goal

User's goal: a stable, aesthetically excellent, **distinctive** design system + component library as the app's foundation (consistent, maintainable, quality-controlled). Under that goal function the ruling stands, strengthened:

1. "非常独特" definitionally excludes the most standard substrate — Tailwind/shadcn optimizes the median app; distinctiveness is non-median by construction (and the product's own history of rejecting five "skin-hunting" theme directions confirms the identity requirement).
2. Agent-friendliness is a documentation/examples/enforcement property, not a paradigm property — evidenced in this very session: the agent followed the system successfully wherever a component/pattern existed (StepRow reuse, vc-check repair) and improvised off-system exactly where the library had a GAP (checkbox row, select). The gap is the failure source; closing the library + Storybook catalog + write-time hooks buys the same agent leverage without the chassis swap.
3. Tailwind does not supply consistency — tokens do; shadcn/lint's existence is proof that the policing need is paradigm-independent.
4. Concessions on record: for a standard-aesthetic CRUD/SaaS goal (not this one), Tailwind+shadcn would win; and a future marketing/landing surface may adopt Tailwind standalone without touching the app chassis.

Real risk of the current path is DS incompleteness (3 components), not Tailwind's absence. Next lever: extract the app's remaining ~15 recurring patterns into design-system (mode cards, check rows, contline selects, popover panels, progress rule, star rating...).

## Addendum 2026-09-15 (3): the headless-layer ruling — slot + pilot

User's third question landed on the correct layer: headless primitives (Radix / Base UI) vs current approach. Ruling refined: **adopt as an architecture SLOT in design-system, validated by one PILOT — not a foundation swap.**

- The three blockers from the Tailwind/shadcn rulings (aesthetic colonization, theme-model conflict, CJK mismatch) all vanish at the headless layer: zero styles rendered, parts styled by Apace semantic classes over the 147-token chassis, zero typography opinions. The only real account is dependency discipline — and the "zero UI deps" doctrine's legislative intent (no foreign SKIN) is untouched by a behavior dependency. The hard 30% (focus trap, ESC, aria, portal, positioning) is exactly what a solo dev should not hand-roll.
- Current interaction surface is thin (theme panel, pause panel, native select, stars, toasts) — no full-layer adoption now (no army before the war).
- Slot default occupant: **Radix** (maturity, unified package, agent-training lineage via shadcn); **Base UI** on watch.
- Pilot: rebuild the theme picker on Radix Popover inside design-system with Apace-token skin + Storybook page — converts the debate into evidence, upgrades real a11y, and becomes the reference pattern every future interaction component copies.
- Final map: utility layer (Tailwind) = no; skin layer (shadcn components) = no; behavior layer (headless) = yes, slot + pilot. Chassis and skin stay Apace's; behavior can be hired.

> **2026-09-16 更正**：本节"Radix 为槽位默认"已被 headless-libraries-for-apace.md 的裁决取代——Radix 维护停滞（2026-08-08 后无推送），创始团队继任产物 **Base UI** 占槽，试点组件相应更正为 Base UI Popover。
