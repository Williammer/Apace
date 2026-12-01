# Scene: maintain

Load `shared/assets.md` first.
Load other references at the steps below, before their dependent actions.

## Contract

- **Input:** `/zflow-e2e:maintain [-m <module>] [Feature/Case IDs or change scope]`.
  Default: project-wide asset alignment, starting with all discoverable Plans
  and reconciling scoped new requirements/entries. Full live verification is
  explicit user intent, not the default. Selection narrows this **Maintenance Pass**.
- **Write:** selected Plans, Specs, test-owned helpers/fixtures/setup and Module
  evidence/**Quality Review**. Product code is read-only; source-grounded Oracles stay
  authoritative over current behavior.
- **Result:** **Maintenance Pass** and **Requirement Verification** are independent.
  Both results use `passed`/`failed`/`blocked`. Actual changes are a separate fact.

## Workflow

### 1. Bind the contract and coverage denominator

Load `shared/tools.md` and `references/vis.md` before discovery/status commands.
Discover all repository Plans via `zf e2e status --json` and the Plan-binding rules
in `shared/assets.md`; this inventory is not the whole product. Reconcile supplied/current
requirements and changed/new entries, retaining unread and unplanned scope. For a
missing Plan, orchestrate Plan internally, then Gen as needed within authorization;
ask for unresolved business/location decisions, not which scene the user should run.
Bind Plans, Specs/helpers, conventions, Review and working-tree diff. With YAML, inspect `zf e2e status -m <module> --json` (`planDiagnostics`, `sourceRecords`, `manifestSecrets`) and `zf e2e run -m <module> --list --json` (`declarations`); otherwise report unavailable checks, not a manufactured anchor. Unknown expectations block dependent work.

After binding, load `shared/oracle.md`, `references/test-plan-best-practices.md`
and `references/plan-spec-analysis.md` before coverage or semantic assessment.
Use scoped Requirements, reviewed risks, roles/branches, combinations and
Case/Oracle obligations as denominator. Reconcile Features/Journeys/Specs;
retain unlinked obligations, justified exclusions and unchecked scope.
Inspect/prove all changed-helper callers, including outside the selection.

Check IDs, duplicates, references and missing branches. Inventory every entry's
proof/gap; one entry cannot prove another. Preserve existing groups and Case grammar.

### 2. Inspect source and Specs

For Source acquisition/refresh, load `shared/source-evidence.md` before retrieval.
Establish the current business basis for this invocation, especially after long
drift; an old Plan and old Specs agreeing does not prove current requirements.
Use current supplied material or scoped retrieval, not continuous remote syncing.
Inspect small or tightly coupled scopes serially. If host policy/capacity permits,
delegate independent inspection units read-only; otherwise disclose serial inspection.
This serial fallback does not apply to the mandatory independent Judge.
Cover every scoped Feature or Journey/Case group. Give units relevant obligations
and files; require evidence/gaps and needed recipes. Children never drive, edit or create PRs.

Apply `references/plan-spec-analysis.md` in both directions: missing declarations
and legitimate unassociated/manual Specs remain visible; IDs are weak associations.

### 3. Declare the required proof set

Load `shared/review.md`, `shared/verification.md` and `references/quality-gates.md` before
declaring proof or writing the Review. Bind the requested completion scope upfront—asset
alignment with related validation (default) or explicit full live verification—and
do not relabel promised full verification as alignment when proof is unavailable.

Before driving, record obligation/role/values, Case/Oracle, assertion, proof and
gap/owner/unblock in `## Maintenance pass`, keeping denominators distinct.
**Scope Exclusions** require contract/constraint reasons; missing prerequisites
keep execution gates `blocked`, and lower-layer checks never replace required
UI/E2E Oracles. Validate related tests/shared callers/Projects after executable
edits per `shared/verification.md`.

### 4. Drive and prove behavior

For new preparation/session decisions, load `shared/project-context.md`.
Before provider/browser-tool calls, load `shared/mcp-tools.md`; auth preparation
needs `shared/auth.md`, and borrowed sessions need `references/cdp.md`.
The coordinator owns all driving. Confirm tool/session, auth/role, safe data/effects
and the repo-grounded Launch/Doctor/Drive/proof/cleanup recipe.
Missing live access blocks dependent verification, not completed source alignment.

Reuse one healthy server/UI serially; isolate CLI drive processes/PTYs.
For explicitly promised full verification, exercise every scoped Feature/entry
and complete its required proof. Otherwise drive only the declared affected proof
set. Recheck corrections under their role/data/combination conditions.
Use `zf e2e run -m <module>` where appropriate. Native passes cover only asserted
predicates; missing/weakened assertions remain gaps. Discovery/viewers are not execution.

Apply shared Doctor/Drive/proof/owned-cleanup rules. For harness/recipe drift,
repair only that drift and retry once; unresolved failure stays blocked.
Preserve failed attempts and readable proof after the final correction/cleanup.

| Observed condition                                                          | Record                                                                                                       |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Entry prevented by a prerequisite, missing tool/recipe, or unattempted path | `blocked`; retain the obligation, attempted route/action, evidence and exact prerequisite/recovery condition |
| Reachable invalid input                                                     | Required rejection and unchanged-state proof                                                                 |
| Supported entry disappeared or role wrongly denied                          | Product difference, not a new prerequisite/exclusion                                                         |

Exclude only by contract scope/supported constraints, not missing fixtures.
Evidence-backed prerequisite corrections do not erase reviewed obligations.

### 5. Correct within authority and re-prove

| Finding                                                 | Action                                                                                        |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Wrong/missing operational description                   | Patch with cited source/live evidence                                                         |
| Missing Case/Oracle or Spec assertion                   | Correct the bound artifact gap even if the app works                                          |
| Working behavior the test cannot drive                  | Minimal test-owned patch; preserve Oracle, stronger assertions, required UI and cleanup       |
| Product regression                                      | Keep the Oracle, Finding and failing native result; no product patch                          |
| Changed/unknown rule or combination selection/exclusion | Ground changes in Sources; scoped human Decision for unknown meaning; no automatic retirement |

Document new test scripts' executable invocation in the consumer recipe.
Apply `shared/review.md`: update `updated` after actual Plan edits and re-inspect
affected Cases before dependent changes/proof. Unknown meaning requires a scoped
human Decision; operational edits do not pause independent work.

Load Gen/Heal guidance for needed corrections. Re-inspect changed
Cases/helpers/callers and validate affected behavior; retain proof and blockers.

## Handoff

Obtain the independent Judge's scoped verdict and actual invocation/raw result
through `shared/review.md`; apply local record checks. Update `## Maintenance pass`
in the existing Review using `assets/quality-report.template.md`; vis adds no proof.

| Maintenance Pass | Completion                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `passed`         | Declared asset alignment complete and independently judged, no unresolved asset defect; if full verification was promised, every required proof/re-proof and owned cleanup is also complete |
| `failed`         | Evidence demonstrates an unresolved test-asset defect after authorized correction/verification; retain the defect and original results                                                      |
| `blocked`        | Required source/Decision/authority or promised proof missing; report affected IDs, actual attempts, evidence and recovery condition                                                         |

Maintenance Pass may be `passed` while Requirement Verification is `failed`:
complete proof can establish a product regression without an asset defect.
Missing required proof leaves the Maintenance Pass `blocked` when full verification
was promised. For alignment-only work, report native validation and Requirement
Verification as blocked/unverified where needed; do not claim a full live pass.
Report actual changed paths/counts or no changes; no-op preserves Plan/Spec bytes
and dates. Changes alone establish neither result.

Git delivery is optional; execute it only when explicitly requested and authorized.
No branch/PR is needed; report delivery failures separately.

Report the completion scope, both results, changes, inspected/executed scope,
exclusions, Findings, proof/cleanup paths and next owner/unblock.
Preserve unrelated edits; self-review/HTML grants no new Run claim or permission
to redefine business expectations.
