# Playwright test case style

Use with `assets/convention.md`. Consumer conventions and source-grounded semantics
take precedence over these defaults. Inspect existing fixtures, specs, config,
auth and data helpers before deciding imports, filenames, or selectors. Import Node
dependencies in fixtures, helpers, POMs and specs by bare package specifier (such as
`@playwright/test`), never relative paths into `node_modules`.
Load `shared/verification.md` for the Drive/proof/cleanup contract, including
actual CLI commands/prompts when the tested entry is a CLI.

## Page objects, fixtures, and separation of concerns

Default structure when the repo has no convention: page objects/POM with one
`PascalCase.page.ts` file per journey area (for example `catalogPage` exposing
the catalog's role-based locators and actions), test fixtures injecting pages
and data, and specs containing only journey steps and Oracle assertions. Page
objects own locators and component actions — via `getByRole` with the accessible
name — never expectations; fixtures own setup/teardown; specs stay readable as
the reviewed journey. Keep this separation when adapting an existing layout.

## Traceable structure

- Keep native `test.describe`, `test`, fixtures and `expect`. Prefer one `test`
  per independent Case; parameterized declarations must keep unique Case IDs.
- Include the stable Case ID and intent in the test title. Preserve the plan's
  test type using native tags or the project's tagging convention.
- Preserve an existing project traceability banner/annotation convention. When
  none exists, use this three-line banner immediately above each Plan-backed
  declaration, with the exact current Case heading on the middle line:

```ts
// ---------------------------------------------------------------------------
// #### TC-001. Catalog - Open an available item. @smoke
// ---------------------------------------------------------------------------
```

A banner provides a weak association; it does not prove Oracle
coverage or replace semantic review.

- Make setup explicit in fixtures/hooks without hiding the behavior under test.
  Mirror meaningful plan actions using named `test.step` blocks and place their
  assertions next to the action. Keep assertion-to-Oracle mapping in concise
  annotations/comments or a traceability table.
- Reuse narrow domain/page helpers only when they improve readability and
  preserve evidence. Do not invent a framework, generic selector engine, second
  runner, global mutable page, or arbitrary wrapper around every assertion.
- One file per coherent feature/journey using the repo layout; do not create
  separate "generated" suites that duplicate canonical specs.

If the consumer uses fixture-owned Page Objects, obtain them from that fixture
rather than constructing them again in specs. Follow the actual base class,
locator initialization and helper conventions. Keep actions and assertions
separate where that is the established pattern; do not impose a fictional
`BasePage` or fixture import on a project without one.

## Locators and real interaction

Prefer accessible locators (`getByRole` with name, `getByLabel`, `getByPlaceholder`,
exact text) scoped to the owning dialog/row/region, then project test IDs; justify
any CSS contract or ordering-based positional check. Derive locators from fresh
snapshots (refreshing after navigation/mutation; recorder `ref` tokens are ephemeral),
UI source or proven helpers, and mark source-only Specs not live-verified.

Drive the real user path: do not replace tested UI actions with HTTP calls,
internal setters, synthetic events or forced clicks on hidden/disabled elements
(authorized API fixtures may handle unrelated setup/teardown, and approved
production-boundary route mocks must disclose unverified downstream effects).
Assert persisted side effects via independent file/record/message observations
before teardown (`shared/verification.md`), not toasts or final screenshots alone.

## Assertions, waiting and failure visibility

Match exact fixture-returned or baseline user data against the reviewed contract
(never copying implementation computations or live shared totals/timestamps),
justify any timeout increase with documented latency, and block unsupported
runtime assertions rather than rewriting semantics. Preserve full failure visibility:
avoid fixed sleeps, `networkidle` readiness shortcuts, error-swallowing `try/catch`,
new `.only`/`.skip`/`.fixme`, `expect.soft` or "A or B" fallbacks; respect
`references/cdp.md` artifact limits.

## Data and isolation

Isolate every test across order, parallelism and prior failures using consumer
fixtures and unique run-owned identifiers within field limits; missing essential
seed/teardown helpers block affected Cases unless safely implementable in test scope.
Register owned resources, processes/containers and scratch paths immediately and
clean up in fixture teardown/`finally` (tolerating already-absent states, preserving
original test failures and surviving `.e2e-evidences/` proof per `shared/verification.md`,
and leaving borrowed contexts/shared servers untouched).

Keep credentials and storage-state content outside specs/plans/manifests, reuse
shared auth rather than repeating login per test unless login is under test, and
never mark session-bound tests CI-ready.

## Example: native fixture and exact Oracles

This fictional fragment illustrates structure only. Use it only if the reviewed
requirement says opening an available item shows that item's exact title and
summary, and the inspected UI really exposes these accessible names. Replace
`@playwright/test` with the consumer's project fixture when needed. This is not a
CDP fixture example.

```ts
import { test, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// #### TC-001. Catalog - Open an available item. @smoke
// ---------------------------------------------------------------------------
test("TC-001 Items - Open an available item", { tag: "@smoke" }, async ({ page }) => {
  await test.step("Open the catalog containing the seeded example item", async () => {
    await page.goto("/catalog"); // Requires the consumer's configured baseURL.
    await expect(page.getByRole("link", { name: "Example item", exact: true })).toBeVisible();
  });

  await test.step("Open the item and verify its reviewed content", async () => {
    await page.getByRole("link", { name: "Example item", exact: true }).click();
    // O-002 and O-003: exact selected identity and content, not just a loaded page.
    await expect(page.getByRole("heading", { name: "Example item", exact: true })).toBeVisible();
    await expect(page.getByText("Example summary", { exact: true })).toBeVisible();
  });
});
```

The seed record is a declared fixture prerequisite, not something this snippet
creates. For mutating cases, use the actual existing ownership/teardown fixture;
do not copy a nonexistent seed/cleanup helper from a reference project.

## Review and execution

Use G1-G8 in `references/quality-gates.md`. Native discovery, authorized targeted
execution and human review are distinct. The execution command must select the
intended test/project and point to native evidence. If execution is unavailable,
report the Spec as unverified with the exact blocker. An MCP recording is
implementation evidence, not a substitute for executing the generated spec.
