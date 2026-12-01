# Scene: gen

Load `shared/assets.md`, `shared/project-context.md`, `shared/oracle.md`,
`shared/review.md`, `shared/tools.md`, `references/plan-spec-analysis.md` and
`references/quality-gates.md`. Defer recording, style and runtime guidance until
reconciliation establishes a needed change.

## Contract

- **Input:** complete source-grounded Cases/Oracles in the current Test Plan.
- **Write:** native Playwright **Specs**, test-owned helpers and derived
  **Quality Review** in the Consumer Project. Preserve every source-grounded **Oracle**;
  product code and business expectations are not repair targets.
- **Stop:** no-op, reviewable Specs with actual native evidence, or explicit
  unverified/blocked scope. Code review remains the human Git/PR process.

## Workflow

### 1. Bind authority and select cases

Apply `shared/project-context.md` to bind the project, Module and existing assets,
then read the full current Plan and selected Cases, Decisions, Oracles and
referenced sources. A missing or unreadable Plan returns to Plan.
An explicit Gen request can implement complete source-grounded Cases directly;
unresolved expectations block only their dependent Cases.

List selected IDs, Requirements, actions/Oracles, preconditions and deferred
Cases/reasons. Historical Sources explain provenance but neither override the
contract nor require a new remote baseline. Unknown Oracles return to planning/
independent review; essential seed/teardown gaps block dependent Cases. Missing
live proof alone may leave complete source-grounded Specs unverified.

### 2. Resolve the consumer convention

Reuse the confirmed convention while its scope and governing files are unchanged.
Inquire only when missing, changed or conflicting. Offer discovered convention
files/links as candidates; accept "I'll provide convention files or links" and
wait rather than guessing. Record the confirmed/reused decision and evidence in
the existing Quality Review.

Read effective config/Projects, scripts, nearby Specs, fixture imports, auth/
bootstrap, data/cleanup and page/selector helpers. Reuse compatible layout,
language, tags, timeouts and reporters. A nearby example is not automatically
a confirmed convention. Resolve native/CDP constraints before imports; load
`references/cdp.md` for CDP and `shared/auth.md` for scoped Setup preparation of
missing/changed auth or seeds.
Do not copy reference-repo imports/URLs/IDs, rewrite config or install a test stack.

### 3. Reconcile current Specs before writing

Use `references/plan-spec-analysis.md` to compare the current Plan with
actual Specs, not just IDs or a prior summary. Read complete working-tree
declarations and relevant helpers, including manual/uncommitted changes; IDs,
titles and old reports only locate possible associations.

Record each Case's action and concrete evidence in the existing Review:

| Action   | Condition                                                         |
| -------- | ----------------------------------------------------------------- |
| `create` | No implementation                                                 |
| `update` | Specific semantic gap                                             |
| `retain` | Actual implementation satisfies the contract                      |
| `retire` | Explicit scope/replacement evidence and authorization for removal |

Unknown Oracles, unread implementations or conflicting rules leave the assessment
`blocked`, not a reconciliation action. Leave the proposed action unset until
decidable; retirement still needs confirmation before applying it.

Check associated and independently legitimate unassociated/manual tests for
duplicates. Missing files/failed reads never authorize retirement. Continue
independent eligible changes when other Cases are blocked.

**All-retain branch:** when the request is accounted for and no semantic gap or
conflict remains, finish with no code changes. Preserve Plan/Spec bytes, dates,
formatting; record scope/action counts and hand off. Skip recording,
generation and trials performed only to create a diff/timestamp. Historical Run
evidence remains historical, not a fresh pass.

### 4. Establish interaction and locator evidence for needed changes

Load `shared/verification.md` and bind the source-grounded Drive/proof/cleanup
recipe. For new source retrieval or live interaction, also load
`shared/source-evidence.md` and `shared/mcp-tools.md`.

Before live generation, reuse confirmed `module.explore` (`explore.tool`), **Session Policy**,
auth/role, safe data/effects, auto-bound CLI/driver and Launch/Doctor; ask only when
Session Policy or live authorization is unset or changed. Follow the **Generator sequence**
in `shared/mcp-tools.md`: isolated browser/state only in a separate test-only
browser; verified attachment and owned tab in a borrowed session, without
browser launch or login seed. Observe each selected action with current snapshots
and check the source-grounded Oracle, not a recorder-inferred success condition.

Use observed semantic locators or inspected source/test-id contracts; without
safe live access, label source-grounded selectors and Specs unverified and
record missing execution as blocked.

### 5. Patch complete native specs

Load `references/test-case-style.md` and `assets/convention.md` before code writes
(page objects/POM with `PascalCase.page.ts`, `getByRole` and `e2e/**/*.spec.ts` apply only
where no repo convention exists). Keep Case IDs in titles, scenario banners and
scoped Oracle assertions.

Consume the current Plan's combination coverage mappings where interactions require them:
parameterized declarations retain exact values, Case/Oracle association, independently
initialized data and a row-specific expected outcome with a distinct diagnosable
native title. Preserve separate Cases when intent or Oracles differ; recheck actual
declarations/assertions against each required row, retaining gaps and blockers.

Patch only recorded gaps. Preserve unrelated steps, stronger compatible assertions,
comments and manual content, and read all callers before changing shared helpers.
Apply `shared/review.md` preimage guards and recheck the bound Plan immediately
before Plan-backed writes (re-inspecting affected Cases if changed; unknown
meaning needs a scoped human Decision). Follow `shared/mcp-tools.md` when
writing or patching Specs with the host editor (and the absent-path guard whenever a session binds a
staged write tool); never overwrite existing Specs via staging tools, and remove
temporary debug/duplicate Specs.

### 6. Recheck semantics and obtain native evidence

Repeat semantic/counterexample inspection for changed Cases/helpers/callers and
apply G1-G8 (`references/quality-gates.md`; G7 execution gate requires authorized
native evidence, not recorder logs). Run existing type/lint checks, `zf e2e setup check --checks specs --package <package> --config <config> --json`
(blocking leftover `.only` or relative `node_modules` imports), and
`zf e2e run -m <module> --list --json` (using `declarations` for exact `Plan-Spec analysis`
lines and single discovery per Project), then execute a targeted trial:

```bash
zf e2e run -m <module> <native-spec-selector> -- --project=<playwright-project-name>
```

Run related tests under affected Projects, including all changed shared-helper
callers, per `shared/verification.md` (broadening only for cross-cutting/unknown
impact, policy or explicit request). Retain command/scope, runtime/session, Run IDs
and proof/cleanup paths; unavailable checks stay unverified.

Hard cap: 2 Heal Cycles per handoff (each a test patch plus native validation,
not a retry/query). Product mismatches remain Findings; environment/auth/data
failures are blockers; passing retries remain flaky.

## Handoff

Obtain the independent Judge's verdict under `shared/review.md`, including all-retain
handoffs; retain its actual invocation/raw output, adverse findings and limits.
An unavailable Judge blocks formal review, not an excuse for self-certification.
If quality/Judge review reports open repairable `P0`/`P1` Spec/helper defects,
auto-repair, re-validate affected tests and re-check with the Judge for up to 3
quality repair rounds (`qualityLoop`, `maxRounds: 3`, separate from runtime Heal
Cycles and counting newly introduced `P0`/`P1` findings); stop and report to the
user if `P0`/`P1` defects remain after Round 3 (`exhausted: true`).
Update the Quality Review using `shared/review.md`; preserve this invocation's
semantic analysis, discovery/trial evidence and unrelated history. Report
file/test/Oracle mapping, action counts, gaps, native outcomes and next actions.
List selected/blocked Case IDs; count only when useful, with explicit scope and
denominators. Native tests and Test Attempts come from retained Runs, not copied
inventories. Optional `specGen.nativeRunId` binds counts only to that Run's exact scope.

Persist Plan-Spec inventory/associations in this Review, not a new registry.
If Plan/Spec/helper content changed after inspection, recheck affected semantics;
otherwise reuse same-invocation evidence. Apply shared local record checks, then
`references/vis.md` only to render; this is not Maintain's full live pass.
Report no-op additions/modifications as zero. Hand code to human review; semantic
contract changes need source-grounded Plan updates and scoped human Decisions
where business meaning is unresolved.
