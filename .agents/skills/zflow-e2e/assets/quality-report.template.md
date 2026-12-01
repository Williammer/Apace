---
schema: zflow-e2e-quality-review/v1
scene: "<plan | maintain | gen | heal>"
module: "<actual Module name>"
artifactPath: "<package-relative artifact path>"
updatedAt: "<actual ISO timestamp>"
judge:
  status: "<actual Judge verdict: passed | failed | blocked>"
  scope: "<exact assessed scope and exclusions>"
  invocation: "<actual host-issued sub-agent invocation reference>"
  report: "<package-relative raw Judge output path or checkable host transcript reference>"
gates:
  - id: "<applicable gate ID>"
    status: blocked
    defect: "<specific defect or unblock condition>"
    evidenceRefs: ["<declared evidence ID>"]
exclusions: []
evidence: []
openQuestions: []
nextAction: "<one concrete next action>"
---

# Artifact quality review: <Module / artifact>

<!-- Single-slot verification record at `<package-root>/.e2e-evidences/e2e-quality-review.md`. Patch existing Review per shared/review.md; keep only applicable sections and remove placeholders. Local file references follow the package-relative contract in shared/review.md. If no usable Judge verdict ran, omit `judge` and unassessed gates and record "independent review did not run" with cause/unblock condition. Optional `specGen` counts require explicit `denominators` and `nativeRunId`; `caseInventory: {path, ids}` checks Plan grammar/IDs only; optional `sourceRetries` records MCP retry budgets (`1 <= attempts <= maxAttempts <= 3`, `userDecision: stop_without_mcp | continue_without_mcp`); optional `findings` (`P0 | P1 | P2`, `open | fixed | blocked`, `introducedInRound`) and `qualityLoop` (`stage: plan | gen`, `0 <= rounds <= maxRounds <= 3`) record bounded P0/P1 auto-repair. -->

## Plan-Spec analysis

- Implementation result: <passed | failed | blocked>
- Analyzed at: <actual ISO timestamp>
- Limitation: <specific scope or uncertainty; omit when none>

| Test ID                 | Spec                          | Line                   | Title          | Plan Cases                              | Assessment                                        | Evidence / gap                         | Exclusion reason                                |
| ----------------------- | ----------------------------- | ---------------------- | -------------- | --------------------------------------- | ------------------------------------------------- | -------------------------------------- | ----------------------------------------------- |
| <unique declaration ID> | <package-relative actual Spec> | <actual positive line> | <actual title> | <Case IDs separated by commas, or none> | <passed / failed / blocked, or empty if excluded> | <specific code/Oracle evidence or gap> | <reasoned scope boundary, or empty if assessed> |

- Scene and mode: <plan | maintain | gen | heal>, plan-backed
- Artifact path / revision: <actual path and file/Git revision>
- Scope: <requirement, journey, and selected Case IDs>
- Inputs: <exact plan/scope, manifest/auth, conventions, source snapshots and decisions>
- Environment: <project, runtime/session, app readiness, or not used>

## Incremental reconciliation

| Case             | Proposed action: create / update / retain / retire | Result: passed / failed / blocked | Current evidence / gap                        | Patch or unblock condition         |
| ---------------- | -------------------------------------------------- | --------------------------------- | --------------------------------------------- | ---------------------------------- |
| <actual Case ID> | <action, or empty if undecidable>                  | <scoped assessment result>        | <Plan Oracle and actual Spec/helper evidence> | <bounded change, none, or blocker> |

- Changes: <actual added/modified/retained/blocked counts and scope>
- Confirmed convention: <decision, human confirmation source, governing files; preserve on later runs>
- Write protection: <target preimages checked; concurrent changes/conflicts and disposition>
- Validation after edits: <actual selected tests/Projects, impact rationale, command/result/artifacts or blocker>
- Local diagnostics: <only actual parse/reference/count/integrity problems>

## Maintenance pass

<!-- Fill for maintain only; omit for other scenes. -->

| Requirement / branch or reviewed risk          | Role / existing combination row and values | Case / Oracle           | Spec / assertion evidence                                | Current proof path                                      | Result / gap / owner / unblock                                                  |
| ---------------------------------------------- | ------------------------------------------ | ----------------------- | -------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| <actual scoped ID/branch; keep unmapped items> | <actual role/data/values and Plan row ref> | <actual IDs or missing> | <checked predicates and supporting declarations, or gap> | <native Run/Explore/assigned-layer evidence or missing> | <planned/implemented/executed/passed distinctions; failure or specific blocker> |

- Scope / outcome: <alignment or promised full verification; selected Modules/obligations and exclusions; Maintenance Pass passed | failed | blocked>
- Actual changes: <changed paths/counts, or no changes; independent of both results>
- Requirement verification: <passed/failed/blocked by requirement/branch, role, selected combination and Oracle; independent of maintenance outcome>
- Contract / source / live coverage: <bound Plan revisions, Spec scope, unmapped obligations, routes/recipes and proof paths>
- Entry blockers / corrections / product findings: <attempted routes, unmet prerequisites, harness fixes or retained product regressions>
- Lifecycle / optional Git delivery: <Doctor checks, owned cleanup, surviving proof; Git delivery only when explicitly requested>

## Heal round

<!-- Fill for heal only; archive full diagnosis at `.e2e-evidences/heal/<round-id>.md` first. -->

- Incident: <exact failed Run ID, command, asset revision and runtime/session>
- Test Attempts: <runId + native testId + project + repeatEachIndex + retry; actual/expected status and attachment paths; missing metadata remains unknown>
- Diagnosis: <archive path, expected Oracle vs observed behavior, earliest deviation, hypothesis ledger and discriminating evidence>
- Repair or Finding: <minimal test-owned patch and unchanged Oracle, product Finding, unresolved cause or blocker>
- Heal Cycles: <heal.attempts / maxAttempts / stoppedReason; at most two patch-and-validate cycles, not native retries>
- Validation / cleanup: <original-condition Run/Test Attempt references, related regression scope, owned cleanup and surviving proof>

## Traceability and gaps

<!-- Gate verdicts live in front-matter `gates` and the raw Judge report; do not duplicate a gate table here. -->

| Requirement / branch | Case / Oracle | Weak Spec file/test hints (gen only)   | State / gap / owner |
| -------------------- | ------------- | -------------------------------------- | ------------------- |
| <ID>                 | <IDs>         | <file and test title or not generated> | <specific state>    |

## Evidence and limitations

- Launch/Doctor: <app root, adapter lookup and recipe source; needed preparation commands/results, healthy reuse or exact blocker; readiness, ownership/auth checks and teardown>
- Drive recipe: <actual cwd, commands/args, route/prompts/locators and source references; runtime/role/data/readiness; source-only gaps>
- Action/state & side-effect proof: <Case/Oracle baseline -> ordered action/log/trace -> resulting state and independent file/row/message/git checks>
- Mock/mode limits: <production boundary and downstream limit; dry-run/test-mode promised vs observed skips, or not applicable>
- Locator & source evidence: <locator -> source/snapshot -> UI state; canonical acquisition record link and omissions>
- Native discovery & execution: <actual commands + artifacts + counts/outcomes, or not run and reason>
- Counterexample & Judge limitations: <wrong behavior each Oracle rejects; unreviewed/unverified scope>
- Side effects, cleanup & human decisions: <owned handles, teardown verification, readable surviving proof and unresolved questions>
