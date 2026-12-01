# Scene: plan

Load `shared/assets.md` and `shared/project-context.md` first.
Load other references at the steps below, before their dependent actions.

## Contract

- **Input:** explicit user Requirements, actual Sources and confirmed Decisions;
  existing Plan, Specs and retrieval history when present.
- **Write:** the current **Test Plan**, missing Module inventory,
  acquisition/Explore evidence and derived **Quality Review**. Business Specs
  belong to Gen. Reuse confirmed native Playwright auth and seeds; missing/changed auth
  follows scoped Setup preparation in `shared/auth.md`.
- **Stop:** hand off the Plan, gaps and next action. Continue to Gen only when
  requested; unresolved business expectations block dependent Cases.

## Workflow

### 1. Establish scope and sources

Load `shared/tools.md` before commands or capability checks.
Apply `shared/project-context.md`: bind the Consumer Project, Test Module and
unique Plan path. Continue an existing draft in place; read its complete content,
source/Decision basis and actual Specs/helpers, including manual edits.
For existing Specs, load `references/plan-spec-analysis.md` before planning changes.

Load `shared/decisions.md` before resolving scope, authority or Oracle decisions.
Confirm only missing or changed business goal, features, roles, Journeys,
scope/output location, supplied Sources and runtime needs. User Requirements
can suffice without Jira/Figma/Linear; retain them as a local Source Snapshot.
Load `shared/source-evidence.md` before Source inventory or acquisition.
Load `shared/review.md` for preimage and Plan-revision rules before inventory writes.
Preserve existing inventories; create missing `e2e-module.yaml` from
`assets/e2e-module.template.yaml` after location confirmation. Record the bound
manifest-relative `plan.path` with `plan.kind: test-plan`.

Acquire every declared Source under its single-record evidence protocol.
Refresh remote materials only on request, changed Requirements or a planning
conflict; snapshots are history, not a synchronized baseline. Before required
provider provisioning, load `shared/mcp-tools.md` for preview/consent.

### 2. Build the Feature, requirement and Journey model

Load `shared/oracle.md` and `references/test-plan-best-practices.md` before
forming acceptance predicates or selecting coverage.
From business information and source analysis, extract domain entities/states,
permissions, acceptance predicates, boundaries and recovery. Create stable
Source/F/J/D/Case IDs and branch-to-Case mappings; R-IDs are optional. Reconcile Feature
candidates with actual Discovery/Explore evidence; unconfirmed inferences and
observed-only behavior remain questions, not Requirements.

Assess result-changing interactions before selecting Cases; expand a rule-scoped
combination matrix only where justified, otherwise record a short rationale. Account
for every in-scope Feature/Requirement/Journey branch; unknown expectations
or unavailable prerequisites remain gaps, not exclusions.

Inspect entry points/feasibility, not implementation-derived Oracles.
Resolve conflicts through scoped human Decisions; block dependent conclusions,
not independent work.

### 3. Explore only when authorized and useful

Apply sections 4-5 of `shared/project-context.md`: adapter-first.
Preparation ownership remains independent of Session Policy.
User-prepared mode does not authorize Agent startup. Source-only: skip Explore;
record gaps.

Without a matching adapter, Plan must ask per `shared/verification.md`
and await selection; no automatic script fallback.

Load `shared/verification.md`, `shared/mcp-tools.md` and applicable
`shared/auth.md`/`references/cdp.md` before **Launch -> Doctor**.
Confirm Session Policy and authorized session/role/data/effects; auto-bind
`explore.tool` (`playwright-cli` default, `agent-browser` fallback) per
`shared/project-context.md`.
Use the existing Context with an owned new page/tab in attach mode; disable
trace/video/screenshots and managed auth. CLI availability alone does not
establish attachment. If attachment fails, ask for a session decision.

Use the selected browser tool's attachment capability (`playwright-cli attach` or
`agent-browser --cdp` / `--auto-connect`) per `references/cdp.md`; verify Context/role
read-only on an owned new tab. Discovery success is not connection proof.
Do not run `zf e2e run` as an Explore diagnostic.
Repair debugging (`chrome://inspect`) without changing confirmed sessions.

Record the feature/entry/state, ordered actions, resulting state, independent
effects and deviations. Save the journal, Checkpoints, permitted images/capture
gaps and Feature/Journey associations under `shared/source-evidence.md`;
publish the Explore index to materialize `e2e-assets/`. Apply owned cleanup and
retain readable proof. Discrepancies remain Findings/questions.

### 4. Gate: verify retrieval evidence before authoring

Load `references/quality-gates.md` before assessing authoring gates.
Apply the **Authoring evidence gate** in `shared/source-evidence.md` before any
Plan content write: declared Jira/Figma/Linear or remote MCP inputs need readable
acquisition evidence. Retry unqualified MCP evidence up to 3 attempts (`1/3..3/3`,
stopping immediately on auth/permission blockers); if attempt `3/3` remains
unqualified, persist `blocked` + `sourceRetries` and ask the user whether to
`stop_without_mcp` or `continue_without_mcp` (keeping declared Sources and
marking dependent Oracles/Cases `blocked`).

### 5. Author complete cases

Patch only affected features, Requirements, Journeys, Decisions, Cases and
cross-references. Preserve stable IDs, unrelated content and manual edits;
apply `shared/review.md` preimage and Plan-revision rules.
Retirement needs scope/replacement evidence, not missing files or failed reads.
If scoped review finds the request already represented without gaps/conflicts,
preserve Plan bytes and `updated`; record a no-op and hand off.

Use `assets/test-plan.template.md` for missing sections and the grammar in
`references/test-plan-best-practices.md`:

1. Include `## Feature map` before `## User journeys` and `## Cases`, preserving
   storyboard links and source-only observation/capture gaps (predicates stay in
   Cases; preserve any existing R-IDs).
2. If result-changing interactions require a matrix, put `## Combination coverage`
   before Cases and map required rows to Case/Oracle IDs or gaps with reason,
   owner and unblock condition; otherwise keep the no-interaction rationale in
   coverage notes. Preserve applicable mappings during incremental work.
3. Load `shared/verification.md` before writing the verification recipe (metadata
   and harness recipes precede Cases; mark source-only handles unverified).
4. Give each independent Case a source-backed Requirement/risk, Journey branch,
   role/data/cleanup, actions and decisive Oracles; retain unknowns in sibling `pending-items.md`.

### 6. Challenge, render and hand off

Apply P1-P8 (`references/quality-gates.md`): verify every in-scope feature appears in the Feature map,
each screenshot link resolves to actual authorized evidence in `./e2e-assets/` relative to the bound Plan,
and selected combinations match actual Case values/Oracles with selection/exclusion evidence for P4/P6.

Load `references/plan-spec-analysis.md` before rechecking revised claims against
actual Specs. Record `passed`/`failed`/`blocked` analysis and concrete missing-Spec
or unread-source diagnostics, not separate lifecycle states.
Save Plan/evidence for the Judge under `shared/review.md`, not a full live pass.
Run `zf e2e status -m <module> --json` to check `manifestSecrets`, `sourceRecords`
and `planDiagnostics` (Case grammar, duplicate IDs and Journey checkpoints). Load
`references/vis.md` and render this Module with `zf e2e vis -m <module>`; compare
authored/parsed IDs, steps, expectations and counts.

## Handoff

Obtain the independent Judge verdict via `shared/review.md`; retain invocation/raw
result. Missing isolation blocks review, never self-certify the Plan. Auto-repair
open repairable `P0`/`P1` Plan findings up to 3 rounds (`qualityLoop`, `maxRounds: 3`),
stopping to report to the user if Round 3 still leaves `P0`/`P1` defects.
Report Plan/evidence/HTML paths, Source completeness, changed/retained/retired IDs,
coverage/gaps, gates and next action.

Name the current Plan and eligible/blocked Cases; start Gen only on request.
Resolve changes to business meaning through scoped Decisions, not inferred
expectations. Update `updated` only when Plan content actually changes.
