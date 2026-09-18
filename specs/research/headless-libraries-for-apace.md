# Which mainstream headless React component library (if any) should fill Apace's open headless slot?

Date: 2026-09-15
Question (from user): "Compare the mainstream HEADLESS React component libraries as of 2026-09, against PRIMARY sources... For EACH: stars/forks/created/last push/release velocity, npm weekly downloads, backing/governance, React 19 + TS7 (tsgo) status, component coverage, API shape + styling interface, bundle footprint (dialog, dropdown), breaking-change history, accessibility approach. Do NOT make the final recommendation — assemble facts + per-library strengths/weaknesses vs Apace." (researched against primary sources: GitHub REST API, npm registry + downloads API, repo source trees and READMEs, vendor docs/changelogs, one HN thread; all read 2026-09-15/16. Bundle numbers measured locally, method below.)

## TL;DR

Evidence assembled, verdict pending (the main session rules). The facts:

- **The center of gravity moved.** Base UI (@base-ui/react, in the `mui` org) hit 1.0 on 2025-12-11, is built by the original Radix/Floating UI people (Colm Tuite, James Nelson et al.) plus MUI staff, and became **shadcn/ui's default primitive base for new projects in July 2026**. It is the busiest of the five (release today-adjacent, monthly minors, 10.9k stars in ~20 months, 9.7M weekly downloads).
- **Radix Primitives is maintained but visibly slowing.** Still WorkOS-backed, still enormous install base (@radix-ui/react-dialog: 50.9M weekly downloads), semver-stable since 1.0 (2021/22) — but last stable publish 2026-07-24, the 1.2.0-rc stream froze 2026-07-31, and the repo hasn't been pushed since 2026-08-08. The founding team's energy is now on Base UI.
- **React Aria Components is the deep-feature option**: widest coverage (~60 modules incl. combobox, toast, tooltip, virtualizer, drag-and-drop), the strongest a11y/i18n/IME posture (documented CJK IME composition fixes), hooks AND components — and the heaviest marginal bundle cost (dialog 25.5 kB gzip; select 57.3 kB).
- **Headless UI is the weakest bet on every axis except fame.** 28.7k stars, but last release 2026-04-07, Vue dormant for 2.5+ years, no toast/slider/tooltip (2.2.10), and Tailwind Labs was **acquired by Shopify in Sept 2026** after disclosing AI-driven revenue collapse (75% of engineering lost jobs in Jan 2026).
- **Ark UI is the coverage per byte champion** — ~60 components including the only shipped **rating-group (star rating, 9.4 kB gzip)** in the five, and it uniquely styles via systematic `data-scope`/`data-part` attributes (close to Apace's semantic-class-name model) — but it is the smallest community (5.4k stars, 728k weekly), burned 5 majors in 16 months (Nov 2023–Mar 2025), and AI agents know it least.
- React 19: **all five support it** in peer ranges. TS7/tsgo: no library-specific breakage reported for any of the five; TS 7.0 RC (June 2026) breaks tooling (compiler API), not published d.ts consumers.
- Bundle floor (dialog, min gzip, react external): Radix 13.6 kB < Headless UI 16.9 < Ark 20.0 < Base UI 23.4 < React Aria Components 25.5.
- Nothing else has entered the mainstream top tier (Ariakit: 8.6k stars but 24k weekly downloads — respected, niche). Companion note: `specs/research/shadcn-ui-for-apace.md` (shadcn itself stays out of scope here; note its three bases are exactly Radix / Base UI / React Aria).

## Radix UI (radix-ui/primitives + unified `radix-ui` package)

**Repo/activity** (GitHub API 2026-09-15): 19,272 stars / 1,241 forks / created 2020-06-19 / last push **2026-08-08**. MIT. No GitHub Releases entries; publishes via npm: last stable `@radix-ui/react-dialog@1.1.23` and unified `radix-ui@1.6.7` both **2026-07-24**; the `1.2.0-rc` / `1.7.0-rc` stream ran daily until **2026-07-31** then stopped. ~7 weeks without any publish at read time. [radix repo]

**npm**: `@radix-ui/react-dialog` **50.9M/wk** (inflated — shadcn and countless templates depend on the scoped packages); unified `radix-ui` **10.1M/wk**. [npm downloads]

**Backing**: WorkOS ("Made by WorkOS" — radix-ui.com header). Acquired Modulz (Radix's origin) in 2022; README carries no funding section. Incentive: design-system cred for WorkOS's enterprise tooling, not revenue. [radix-ui.com]

**React 19 / TS7**: peers `^16.8 || ^17 || ^18 || ^19 || ^19.0.0-rc` since 1.1.4 (published 2024-12-17); `@types/react: *`. No tsgo-specific issues found (oldest thorn is phantom `@types/react` dep, radix-ui/primitives#1896, unrelated to tsgo). [registry 1.1.4] [tsgo search]

**Coverage** (source tree `packages/react/`, 2026-09): ~35 primitives — accordion, alert-dialog, avatar, checkbox, collapsible, context-menu, dialog, dropdown-menu, hover-card, label, menu, menubar, navigation-menu, popover, progress, radio-group, scroll-area, select, separator, slider, switch, tabs, toast, toggle-group, toolbar, tooltip, otp-field, password-toggle-field... **No combobox** (the long-standing gap; shadcn pairs Radix with `cmdk` for it). **No drawer, no rating.** [radix tree]

**API/styling**: compound components (`Dialog.Root/Trigger/Portal/Overlay/Content`) + `asChild` Slot polymorphism; styling via `data-state`/`data-*` attributes and className passthrough; tree-shakeable scoped packages or unified `radix-ui` import (measured +0.6 kB over scoped for dialog — tree-shaking of the unified package works).

**Bundle** (measured, method at end): dialog **13.6 kB** gzip (smallest of the five); dropdown-menu **29.7**; select **29.9**; slider **9.7**.

**Stability**: the industry reference for semver discipline — 1.0 since 2021/22, four years of patch/minor only; the 2025 unified-package change was additive (shadcn shipped a codemod, Jun 2025). Reputation risk is the *cadence*, not breakage: community openly asks where the maintainers went (tldraw evaluating a Base UI move; "Is your shadcn project at risk" essays). [shadcn changelog] [HN/community]

**a11y**: WAI-ARIA-first, the library that popularized a11y-complete primitives (focus-scope, dismissable-layer, escape-keydown are first-class packages in the tree). No IME/i18n story beyond a `direction` package.

**vs Apace**: + smallest bundles, agent-familiarity jackpot (largest LLM training corpus via shadcn), 4-year semver record, covers popover/dialog/menu/toast/select/slider — everything on Apace's current list except star rating. − No combobox for chapter search; maintainer-attention signal is objectively down (rc freeze, 5-week push gap); if the Radix→Base UI succession completes, Apace would be adopting the outgoing generation.

## Base UI (@base-ui/react, mui/base-ui)

**Repo/activity**: 10,906 stars / 542 forks / created 2024-02-23 / pushed **2026-09-15** (today, at read time). MIT. Releases: **1.0.0 2025-12-11** → 1.1 (2026-01-15), 1.2 (02-12), 1.3 (03-12), 1.4 (04-13/20), 1.5 (05-19), 1.6 (06-18), 1.7 (08-04), **1.8.0 2026-09-04** — clean monthly minors, 12 versions total on npm. [base-ui repo] [base-ui releases] [registry]

**npm**: `@base-ui/react` **9.7M/wk** — nine months from 0 to shadcn-default-scale numbers; the parked old name `@base-ui-components/react` sits at 1.0.0-rc.0, 352k/wk. [npm downloads]

**Backing**: repo lives in the **MUI org**; README: "From the creators of Radix, Floating UI, and Material UI" — team lists Colm Tuite (Radix co-founder), James Nelson (Floating UI), Marija Najdova, Flavien Delangle, Jenna Smith, Michał Dudak (MUI), Aarón García. MUI is a company (funded by commercial products), so this is the best-resourced engineering bench of the five. [base-ui README]

**React 19 / TS7**: peers `^17 || ^18 || ^19` (born React-19-ready). Note: root peers include `date-fns ^4` + `@date-fns/tz ^1.2` (for date components); in my npm-11 bench install neither landed in node_modules and 0 bytes of date-fns appear in the dialog bundle — cost is confined to date primitives, but the peer declaration is root-level. No tsgo-specific issues found. [registry] [bench]

**Coverage** (~50 exports): accordion, alert-dialog, **autocomplete**, avatar, button, checkbox(-group), collapsible, **combobox**, context-menu, **drawer**, field, fieldset, form, input, menu, menubar, meter, navigation-menu, number-field, otp-field, popover, preview-card, progress, radio(-group), scroll-area, select, separator, slider, switch, tabs, **toast**, toggle(-group), toolbar, tooltip, CSP/Direction providers, `useRender`. Covers everything Apace lists now and likely needs later — except rating. [installed exports]

**API/styling**: compound parts (`Dialog.Trigger/Backdrop/Popup`; `Menu.Positioner/Popup/Item`), `useRender` + render-prop customization, `data-*` state attributes, className props, `mergeClassNames/mergePropsN` utilities. Spiritually Radix 2.0: same mental model, renamed parts.

**Bundle** (measured): dialog **23.4 kB** gzip; menu **51.8** (heaviest of the five); select **44.8**. Consistently the heaviest or second-heaviest per primitive — the price of the newest, most general internals.

**Stability**: pre-1.0 2025 was the churn era (part renames popup/positioner during betas); since 1.0 the monthly minors have been additive. Nine months of post-1.0 track record — short but clean. shadcn making it the default (2026-07) is a strong ecosystem commitment signal; shadcn explicitly told Radix users "we're not migrating; keep shipping." [shadcn changelog]

**a11y**: same lineage and bar as Radix (WAI-ARIA patterns, tested against AT); InfoQ coverage of the 1.0 centered on accessibility. No IME/i18n story documented beyond DirectionProvider (RTL). [InfoQ]

**vs Apace**: + widest current-and-future coverage match (combobox, drawer, toast, toolbar, field), best-funded team, fastest-improving, the direction the shadcn corpus (and thus AI agents) is migrating to. − Heaviest bundles of the five per primitive (dialog 23.4 vs Radix 13.6 gzip), young post-1.0 history, and part-naming churn memory from 2025 betas; agent familiarity still materially behind Radix today.

## React Aria / React Aria Components (adobe/react-spectrum)

**Repo/activity**: 15,869 stars / 1,572 forks / created 2019-09-13 / pushed **2026-09-15**. Apache-2.0. RAC releases: 1.0.0 **2023-12-20** → **1.21.0/1.21.1 2026-09-04**, steady 6–8-week minors (1.17 Apr, 1.18 May, 1.19 Jun, 1.20 Jul, 1.21 Sep 2026); the styled sibling `@react-spectrum/s2` ships in lockstep. [rs repo] [rs releases]

**npm**: `react-aria` (hooks) **6.6M/wk**; `react-aria-components` **3.1M/wk**. Note: `@react-spectrum/react-aria-components` (scoped name from the task brief) **does not exist** — the packages remain unscoped. [npm downloads] [registry 404]

**Backing**: Adobe (corporate, Apache-2.0, powers Adobe's own product UI); a dedicated a11y/i18n team. The least dependent on any one maintainer's attention of the five.

**React 19 / TS7**: peers `^16.8 || ^17rc || ^18 || ^19.0.0-rc.1` (range includes 19 stable) on both react-aria 3.52.1 and RAC 1.21.1. No tsgo-specific issues found. [registry]

**Coverage** (~60 src modules, widest): autocomplete, breadcrumbs, calendar, checkbox, color-picker family, **combobox**, date-picker/date-field, dialog, disclosure, drag-and-drop/drop-zone, form, grid-list, listbox, menu, meter, modal, navigation-tree, number-field, popover, progress-bar, radio-group, search-field, select, separator, slider, switch, table, tabs, tag-group, text(-field/-area), **toast**, toggle-button(-group), token-field, toolbar, tooltip, tree, **virtualizer**. Everything Apace wants plus table/virtualizer/DnD if the reading app grows. [rac tree]

**API/styling**: the only one offering **both** layers — headless hooks (`react-aria`, `react-stately`) for bespoke components, and RAC compound components for speed. Every component takes className + render props; state lands as `data-focused`, `data-pressed`, etc. Composition model (Popover wraps Dialog wraps ListBox) is unusual: fewer parts, more nesting.

**Bundle** (measured): dialog+popover **25.5 kB** gzip; menu **48.5**; select **57.3** (heaviest select of the five). The shared runtime amortizes across many components, but Apace needs few — so RAC would carry the highest marginal cost for its first two or three primitives.

**Stability**: hooks stable since 2020; RAC 21 minors in 2.75 years, no majors. Occasional styling-API tweaks were the main community friction. Reputation: "boring in the good way."

**a11y**: the reference implementation — Adobe's a11y team, tested with NVDA/JAWS/VoiceOver, and the **only library of the five with a documented CJK IME story**: release notes ship IME composition fixes (1.21.0: "Fix IME composition in Firefox"), `@internationalized/*` gives Intl.Collator filtering, localized dates, RTL. Caveat for a CJK-first product: IME is handled but not perfectly — open issues include autocomplete virtual-focus during CJK composition (#10126), SearchField dropping CJK characters (#10249), table typeahead capturing keys mid-composition (#6037). Being *able to file those bugs against the library* is itself the differentiator; the other four have no IME handling documented at all. [react-aria.adobe.com] [rs issues]

**vs Apace**: + best a11y/i18n/IME posture (matters for CJK-first), both-hooks-and-components, widest coverage, most institutional backing, calmest release discipline. − Highest bundle cost per primitive by a wide margin at Apace's small scale; API model (composition + providers + the React Spectrum naming universe) has the steepest agent-familiarity gradient after Ark; a hooks+components duality can tempt over-engineering.

## Headless UI (@headlessui/react, tailwindlabs/headlessui)

**Repo/activity**: 28,740 stars (most-starred of the five) / 1,201 forks / created 2020-09-16 / last push **2026-04-13**. MIT. Releases: **2.2.10 2026-04-07**, then silence; prior gaps 2025-07 → 2025-09 → 2026-04. Feature work effectively ended with v2.2 in 2024. [hui repo] [hui releases]

**npm**: `@headlessui/react` **5.4M/wk** (large installed base, flat momentum).

**Backing**: Tailwind Labs → **acquired by Shopify**, announced ~2026-09-13 (HN thread, 1,130 points). Context from a January 2026 maintainer comment: docs traffic down ~40% since 2023, "75% of the people on our engineering team lost their jobs," AI cited as the cause. Headless UI was already the side project; stewardship post-acquisition is unknown. [HN] [PR comment]

**React 19 / TS7**: peers `^18 || ^19 || ^19rc` since 2.2.0 (Dec 2024). Works fine; nothing tsgo-specific.

**Coverage** (65 exports ≈ 11 primitives): button, checkbox, combobox, dialog(+backdrop/panel/title), disclosure, field/input/label/fieldset, listbox (select), menu, popover, radio-group, switch, tabs, transitions, portal. **No toast — verified absent from 2.2.10's exports** (Apace's undo-toast need fails here). No slider, no accordion, no rating; a `tooltip` directory exists on main but is **not in the published 2.2.10**. [installed exports]

**API/styling**: compound components with a render-prop-first styling contract (`render={<MyThing className={open ? 'x' : 'y'}} />`), Tailwind-idiomatic; smallest conceptual surface of the five — one package, no subpaths.

**Bundle** (measured): dialog **16.9 kB** gzip (second-smallest); menu **32.9**; select(listbox) **34.8**. One monolithic package: single primitive ≈ whole library cost, but cheap per component if you use many.

**Stability**: v1→v2 (May 2024) was a real breaking migration (component/prop renames); 2.x since stable. The concern is not semver, it's *stagnation*: Vue package dormant 2.5+ years (React-only fixes never ported — e.g. scroll-lock fix PR #3796), community threads flatly call it a dead end. [hui issue #3682]

**a11y**: correct WAI-ARIA for what ships; the sparsest coverage means the a11y ceiling is set by the missing components (write your own toast/slider a11y). No i18n/IME posture.

**vs Apace**: + tiny API to learn, decent bundles, huge legacy corpus (agents know it well). − Missing toast, slider, tooltip(today) outright; five months without a release; governance just changed hands under financial duress. Every one of Apace's interaction needs it *does* cover, another library covers equally or better.

## Ark UI (@ark-ui/react, chakra-ui/ark)

**Repo/activity**: 5,393 stars / 217 forks / created 2022-10-26 / pushed **2026-09-15**. MIT. `@ark-ui/react@5.39.2` released **2026-09-13** — the highest release velocity of the five (near-weekly for three years, four framework targets in lockstep). [ark repo] [ark releases]

**npm**: `@ark-ui/react` **728k/wk** — smallest of the five by ~4x vs the next.

**Backing**: lives under the **chakra-ui org**; built by the Chakra/Zag lineage (README: "Built on top of Zag.js state machines... perfect parity across React, Solid, Vue, and Svelte"). No corporate owner; funded by the Chakra ecosystem's sponsorship model. Maintainer-bus-factor is a real consideration. [ark README]

**React 19 / TS7**: peers `>=18`. No tsgo-specific issues found. [registry]

**Coverage** (~60 components, the longest list): accordion, angle-slider, avatar, carousel, checkbox, clipboard, collapsible, color-picker, combobox, date-input/date-picker, dialog, download-trigger, **drawer**, editable, field, fieldset, file-upload, floating-panel, hover-card, image-cropper, json-tree-view, listbox, menu, navigation-menu, number-input, pagination, pin-input, popover, progress, qr-code, radio-group, **rating-group**, scroll-area, segment-group, select, signature-pad, slider, splitter, steps, swap, switch, tabs, tags-input, timer, **toast**, toggle-group, tooltip, tour, tree-view. Only library shipping a **star rating primitive** (Apace's exact need) and a combobox, drawer, toast, tooltip, slider in one box. [ark tree]

**API/styling**: compound components with a formal Anatomy; every part addressable via **`data-scope="rating-group" data-part="control"`** systematic attributes — the closest philosophical match to Apace's semantic-class-names-in-one-stylesheet model (CSS can target parts without per-component class plumbing). Zag machines are also directly usable. Subpath imports (`@ark-ui/react/dialog`) keep per-component cost isolated.

**Bundle** (measured): dialog **20.0 kB** gzip; menu **33.3**; select **33.2**; **rating-group 9.4** (cheapest nontrivial primitive measured anywhere in this note).

**Stability**: the roughest major-version history of the five — **5 majors in 16 months** (1.0 2023-11-09, 2.0 2024-01-30, 3.0 2024-05-24, 4.0 2024-09-25, 5.0 2025-03-06, a perf rewrite to React-native reactivity claiming 1.5–4x). v5 has since been calm (18 months of minors). Multi-framework parity is a maintenance tax that cuts both ways for a React-only consumer. [ark npm time] [ark v5 notes]

**a11y**: README claims WCAG compliance "tested with real assistive technologies"; Zag machines implement WAI-ARIA patterns; community reputation good, independent AT-audit depth not comparable to Adobe's published program.

**vs Apace**: + only library covering 100% of Apace's named interactions *including star rating*; attribute-based styling aligns with Apace's one-stylesheet system; cheap subpath bundles; very fast fixes. − Smallest community/ecosystem by far (agents know it least — biggest friction for a solo-dev+agents workflow), no institutional backer, and a majors-heavy recent past; long-tail components (qr-code, signature-pad, tour) hint at breadth-over-depth incentives.

## Comparison table

| | Radix | Base UI | React Aria (RAC) | Headless UI | Ark UI |
|---|---|---|---|---|---|
| Stars / forks | 19,272 / 1,241 | 10,906 / 542 | 15,869 / 1,572 | 28,740 / 1,201 | 5,393 / 217 |
| Created / last push | 2020-06 / **2026-08-08** | 2024-02 / 2026-09-15 | 2019-09 / 2026-09-15 | 2020-09 / **2026-04-13** | 2022-10 / 2026-09-15 |
| Latest release (date) | 1.6.7 (2026-07-24) | 1.8.0 (2026-09-04) | RAC 1.21.1 (2026-09-04) | 2.2.10 (2026-04-07) | 5.39.2 (2026-09-13) |
| npm weekly (main pkg) | 50.9M scoped / 10.1M unified | 9.7M | 6.6M hooks / 3.1M RAC | 5.4M | 728k |
| Backing | WorkOS | MUI (company) + Radix/Floating UI founders | Adobe | Tailwind Labs → **Shopify (2026-09)** | Chakra ecosystem, sponsored |
| React 19 peers | yes (since 2024-12) | yes (17–19) | yes | yes (since 2024-12) | yes (>=18) |
| tsgo/TS7 | no issues found | no issues found | no issues found | no issues found | no issues found |
| Apace needs now: popover/config-panel/toast | all ✓ | all ✓ (+drawer) | all ✓ | popover ✓, dialog ✓, **toast ✗** | all ✓ (+drawer) |
| native select | custom Select | custom Select | custom Select | Listbox | custom Select |
| star rating | ✗ DIY | ✗ DIY | ✗ DIY | ✗ DIY | **✓ RatingGroup (9.4 kB gz)** |
| combobox (future) | **✗** | ✓ | ✓ | ✓ | ✓ |
| tooltip / slider | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | ✗ (unreleased) / ✗ | ✓ / ✓ |
| API shape | compound + asChild | compound + useRender | **hooks AND components** | compound, render-prop styling | compound (Anatomy) + Zag machines |
| Styling contract | data-state attrs | data-* + className | className + data-* | render props | **data-scope/data-part** |
| Bundle: dialog / menu (gzip kB, measured) | **13.6 / 29.7** | 23.4 / 51.8 | 25.5 / 48.5 | 16.9 / 32.9 | 20.0 / 33.3 |
| Bundle: select (gzip kB) | 29.9 | 44.8 | **57.3** | 34.8 | 33.2 |
| Breaking history | 0.x churn → 1.0 stable 4+ yrs | 2025 beta churn → 1.0 calm | majors: none (21 minors) | v2 (2024-05) big break | **5 majors in 16 mo**, calm since |
| a11y reputation | WAI-ARIA reference | same lineage | **gold standard + i18n/IME** | solid, sparse coverage | WCAG, Zag patterns |
| CJK/IME posture | none documented | DirectionProvider (RTL) | **documented fixes + open CJK issues** | none documented | none documented |
| Agent familiarity (inferred from corpus size/ecosystem) | highest (shadcn default for years) | rising fast (shadcn default since 2026-07) | medium | high (legacy corpus) | lowest |

## Apace-specific footnotes (facts, not recommendations)

- The proposed Radix Popover pilot would add ~13–14 kB gzip for the popover primitive alone (dialog measured 13.6; popover shares most internals with it and the measured select/slider numbers cluster ~10–30 kB).
- "Native select" need: none of the five wraps the native `<select>` — all ship the custom listbox pattern. A truly native select needs no library at all (ponytail rung 4).
- Apace's existing custom Hint covers tooltip today; every candidate except Headless UI 2.2.10 ships a tooltip if Hint is ever replaced.
- IME: only React Aria documents composition-event handling; its own open CJK issues show even the best case is imperfect. Whatever library is chosen, chapter-search combobox filtering for CJK will be Apace's own code either way.
- Bundle methodology (so numbers are reproducible): minimal JSX entry per primitive, esbuild 0.28.2 `--bundle --minify --format=esm --jsx=automatic`, react/react-dom/jsx-runtime external, gzip via `gzip -c`. Versions: @radix-ui/react-dialog 1.1.23, @radix-ui/react-dropdown-menu 2.1.24, radix-ui 1.6.7, @base-ui/react 1.8.0, react-aria-components 1.21.1, @headlessui/react 2.2.10, @ark-ui/react 5.39.2, react 19.3.0. Single-primitive entries; a real app amortizes shared runtime across components, so second-component costs are lower than the table's per-primitive numbers suggest.

## Sources (primary unless noted)

- GitHub API, read 2026-09-15/16: [radix-ui/primitives](https://api.github.com/repos/radix-ui/primitives) (stars/push; `packages/react` tree), [mui/base-ui](https://github.com/mui/base-ui) (+ [releases](https://github.com/mui/base-ui/releases), [README team list](https://github.com/mui/base-ui#readme)), [adobe/react-spectrum](https://github.com/adobe/react-spectrum) (+ releases, `packages/react-aria-components/src` tree), [tailwindlabs/headlessui](https://github.com/tailwindlabs/headlessui) (+ releases, `packages/@headlessui-react/src/components` tree), [chakra-ui/ark](https://github.com/chakra-ui/ark) (+ releases incl. `@ark-ui/react@5.0.0` notes, `packages/react/src/components` tree), [ariakit/ariakit](https://github.com/ariakit/ariakit) (watchlist).
- npm, read 2026-09-15: [downloads API last-week](https://api.npmjs.org/downloads/point/last-week/radix-ui) (radix-ui, @radix-ui/react-dialog, @base-ui/react, @base-ui-components/react, react-aria, react-aria-components, @headlessui/react, @ark-ui/react, ariakit); registry manifests for peer ranges and publish times (radix-ui 1.6.7, @radix-ui/react-dialog 1.1.4/1.1.23 + time series, @base-ui/react 1.8.0, react-aria-components 1.0.0/1.21.1, react-aria 3.52.1, @headlessui/react 2.2.0/2.2.10, @ark-ui/react major-version dates; @react-spectrum/react-aria-components → 404).
- Vendor/docs: [radix-ui.com](https://www.radix-ui.com/) ("Made by WorkOS"), [base-ui.com](https://base-ui.com/), [react-aria.adobe.com](https://react-aria.adobe.com/) (+ [v1.21.0 release notes](https://react-aria.adobe.com/releases/v1-21-0) — IME composition fix), [headlessui.com](https://headlessui.com/), [ark-ui.com](https://ark-ui.com/).
- Community (secondary, used only for governance/reputation claims): [shadcn/ui changelog — Base UI default, 2026-07](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default); [shadcn radix-ui migration, 2025-06](https://ui.shadcn.com/docs/changelog/2025-06-radix-ui); [HN: Shopify acquires Tailwind](https://news.ycombinator.com/item?id=49626190) (~2026-09-13, incl. the Jan 2026 maintainer comment on AI impact); [InfoQ: Base UI v1](https://www.infoq.com/news/2026/02/baseui-v1-accessible/); [Headless UI Vue dormancy issue #3682](https://github.com/tailwindlabs/headlessui/issues/3682); React Aria CJK IME issues [#10126](https://github.com/adobe/react-spectrum/issues/10126), [#10249](https://github.com/adobe/react-spectrum/issues/10249), [#6037](https://github.com/adobe/react-spectrum/issues/6037); [Microsoft: TypeScript 7.0 RC](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0-rc/) (tsgo mainline, June 2026).
- Local measurement: esbuild bundle bench, /tmp/headless-bench (entries and commands preserved there), 2026-09-15.

## 裁决（main session, 2026-09-16）

**槽位默认住户：Base UI。** 硬事实链（GitHub API 复核）：Radix primitives 自 2026-08-08 起无推送、rc 流 7 月底冻结；创始团队的去向产物 Base UI（MUI org 背书、月度 minor、2026-09-15 仍在推送）是谱系上的继任者。今天试点 Radix = 采纳上一代。API 由同一团队按继任者设计，Radix 习语（compound parts + data-attributes）可迁移，代理熟练度覆盖两者。体积代价（dialog 23.4 vs 13.6 kB gzip，+1% 于现有 951kB JS）为谱系正确性支付，值得。

**各库处置**：
- **React Aria/RAC** — 专家备选席位：唯一有 IME composition 处理文档的库；若章节搜索 combobox 的 CJK 输入行为在 Base UI 上不合格，该单点换用 RAC（互不排斥）。 Adobe 机构资助是最稳的治理。
- **Radix** — 退役观察：5+ 周停滞 + 团队注意力转移；若其恢复活跃可重审。
- **Headless UI** — 出局：治理风险集中（5 个月无发布、Vue 侧休眠 2.5 年、Tailwind Labs 被 Shopify 收购于 AI 冲击下的收入崩塌之后）——28.7k stars 是历史体量不是当前健康度。
- **Ark UI** — 出局：发布节奏最好、唯一自带 RatingGroup，但 728k 周下载意味着最薄的代理语料与最小社区；不为一颗星引入第五种依赖。

**修正**：前一份笔记（shadcn-ui-for-apace.md Addendum 3）的试点建议由 Radix Popover 更正为 **Base UI Popover**。语料注记：shadcn 文档仍以 radix 为主体（2026-09-16 实测 224:10），"Base UI 默认化"是趋势判断而非既成事实，裁决不依赖该判断。
