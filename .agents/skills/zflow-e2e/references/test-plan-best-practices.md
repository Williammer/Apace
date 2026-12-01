# Test plan best practices

- [From sources to a coverage model](#from-sources-to-a-coverage-model)
- [Feature map](#feature-map)
- [Case selection and granularity](#case-selection-and-granularity)
- [Combination coverage](#combination-coverage) & [State-machine exploration](#state-machine-exploration)
- [Case contract](#case-contract) & [Markdown dialect](#markdown-dialect-and-visualization)

Author a reviewable, source-grounded testing contract that another engineer can
implement without guessing; volume and exhaustive input lists do not establish quality.

## From sources to a coverage model

Before writing cases, extract a compact domain vocabulary, actors/permissions,
entities and lifecycle states, entry/exit points, dependencies, and acceptance
criteria. Preserve the user's terminology; replace reference-project entities,
paths, accounts and constraints with evidence from this consumer.

Maintain these inventories in the plan:

| Inventory         | Required content                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| Scope             | Business goal, in/out boundaries, role/environment assumptions, exclusions and reasons                         |
| Sources           | Stable source ID, exact URL/path, consumed version and snapshot/section, retrieval state                       |
| Case expectations | Stable Case/Oracle IDs, role/precondition, observable predicate and source/Decision references; R-IDs optional |
| Decisions         | Stable D-ID, conflicting alternatives, affected R/Oracle/Case IDs, human decision or blocker                   |
| Feature map       | Stable F-ID, business outcome, entry/role, J/Case/source links and explicit gaps                               |
| Journeys          | Stable J-ID, actor, start state, ordered states/actions, branch conditions, terminal outcomes                  |
| Coverage          | Requirement + branch + critical combination -> Case/Oracle IDs, or explicit gap, reason and owner              |
| Data              | Required records/roles/states, safe setup, ownership, cleanup and isolation                                    |
| Verification      | Repo-grounded Drive recipe, action/state/effect proof paths and owned teardown per `shared/verification.md`    |

Requirements describe expected behavior; implementation and App Explore describe
what currently exists. Label statements `source-stated`, `human-confirmed`,
`inferred`, `observed`, or `conflicted`. Only resolved, source-grounded expectations
may become executable Cases. Conflicts do not have a universal "ticket beats design"
rule; seek a scoped decision. A source-stated expectation still needs contextual
interpretation; a document label does not establish correctness.

Use two macro views by default: `## Feature map` and `## User journeys`.
Keep detailed acceptance predicates, roles/data, source references and Oracles in
Cases. A separate `## Requirements` table, R-IDs and repeated coverage summaries
are not required. Preserve external requirement IDs and existing Plan references
when present; do not drop unmapped source obligations simply because no Case exists.
Unresolved obligations belong in the Feature/Journey gaps and sibling `pending-items.md`
(`assets/pending-items.template.md`), never inline in `test-plan.md`.

Do not silently remove an inaccessible source, an unmapped requirement, or a
branch that cannot currently be exercised. Separate planning completeness from
execution feasibility. A known requirement with unavailable data can be planned
but must carry its execution blocker.

## Feature map

The source-grounded Requirements, role/branch predicates, selected combinations and
Oracles define the testing contract. The Feature map organizes reusable user
entries, driving knowledge and operational Gotchas; reference those predicates
and Cases rather than copying a second set of expected rules. Its inventory,
entry reachability and screenshots do not establish requirement coverage.
Use the scoped contract inventory as the denominator even when a requirement
has no Feature/Case link. Roles can change expected behavior as well as setup.

Include `## Feature map` before Journeys and Cases. Build it from collected
business information and source analysis, then reconcile it with real scoped
application Discovery/Explore. It inventories what users can do and why; Journeys
retain the ordered paths and screenshot storyboards through those features.
Reuse stable F-IDs on refinement and account for every in-scope feature, including
features whose implementation, evidence or cases are blocked.

Lightweight by default: one row per feature with business outcome, entry/role,
Journey/Case/source links and evidence or gap. Add operational detail only
where applicable; reference Case Oracles rather than duplicating rules.

For each feature, record:

- Name/area and business outcome; role, actual entry page/route/action and relevant
  preconditions, controls, states, validation, permissions and recovery rules.
  Include only applicable source-backed or observed details; label unknowns.
- Case/Oracle and source/decision IDs for expected rules, separately from current
  observations. Link Journey branches and Case IDs, or a gap with reason/owner.
  An observed-only feature remains a finding/question until its scope and rule
  are confirmed; visible UI alone does not establish a business expectation.
- Discovery/Explore status and observation journal/index path, checkpoint IDs,
  inspected role/state and observation time. Reuse captures through
  `shared/source-evidence.md`; the same checkpoint may support multiple features
  and a Journey without duplicating images or changing the Explore index schema.

In `## User journeys`, give each Journey a role, start state, ordered path,
meaningful branches/outcomes, declared `**Checkpoints:**` (`entry`, critical
transition/branch, and terminal outcome IDs), and linked Cases or explicit gaps.
Keep each path scannable; put step-by-step actions and detailed acceptance
predicates in Cases. Publish every declared checkpoint via `zf e2e explore publish <explore-id> -m <module> --apply`
under `shared/source-evidence.md` so captured screenshots are materialized into sibling
`e2e-assets/` alongside `test-plan.md` (missing `e2e-assets/` files for declared checkpoints surface as explicit
missing-checkpoint gaps in `vis.html` and local `status` verification). For captured states,
reference key-state images in that Journey from sibling `e2e-assets/` with descriptive alt text, e.g.
`![F-001: editor sees the empty-title error](./e2e-assets/cp-002.png)`,
and identify its checkpoint beside it (`(cp-002)`), or rely on `./e2e-assets/<checkpoint-id>.png` auto-resolution for declared `**Checkpoints:**`. `vis` links `Feature map`
Journey/checkpoint tokens directly to their `User journeys` storyboard anchors.
Resolve image links relative to the Plan file (`./e2e-assets/...`), even when the Plan
is in a nested `plan/` folder; screenshot paths inside an Explore index remain
relative to that index's directory under `<package-root>/.e2e-evidences/explore/`. Verify linked files exist and correspond to the recorded feature/state.
Credentials and sensitive data follow the existing masking/storage rules.

For source-only or attach-current plans, use `not-explored` or `attach-current` with the reason and needed verification;
for unsupported, failed or blocked capture, retain the checkpoint status/reason in the published Explore index
and available text observations without an image link. Distinguish missing live
evidence from missing requirements or cases. Screenshots establish observed UI
context, not business authority, test execution or coverage.

## Case selection and granularity

Cover critical end-to-end journeys plus distinct risk dimensions (validation and
actual documented boundaries without invented limits; allowed/forbidden lifecycle
and reload persistence; role permissions distinguishing hidden/disabled/rejected;
empty/error/recovery; contract-backed UI/accessibility) and mark each covered,
out of scope, irrelevant or blocked. Keep one coherent user intent per Case;
parameterize only when steps and Oracles truly match.

## Combination coverage

Always assess result-changing interactions before selecting Cases. If there are
no result-changing interactions, record a short source-grounded rationale in
existing coverage notes; no matrix or extra section is required. Unknown
interactions remain a gap, not a "no interaction" shortcut.

Expand a rule-scoped matrix when roles/ownership/states, boundary combinations,
error precedence or cross-feature dependencies change the expected result.
Trigger by business semantics, not Case count or a complexity-mode setting.
Its purpose is to expose missing interactions, not maximize a Cartesian product.
For such rules use this sequence:

1. Inventory each in-scope Feature, requirement and Journey branch. For each
   rule, list only dimensions that can change its outcome: role/permission,
   initial lifecycle or data state, action, input equivalence class or documented
   boundary, dependency outcome, and relevant runtime/environment. Ground values
   in sources or reviewed decisions; retain unknown values as clarification.
   Cover finite selection subsets, including empty selection, only when their
   interaction is part of the contract.
2. Record constraints and expected outcomes before reducing the matrix.
   Record evidence-backed **Scope Exclusions** for contract constraints or
   out-of-scope combinations; unknown expectations and missing execution
   prerequisites remain blocked obligations. An invalid
   input that a user can submit is a negative case, not an unreachable row.
   Missing auth, data or runtime retains the required row and its blocker.
3. Choose combinations by rule and risk. Fully enumerate small, bounded decision
   tables whose dimensions interact. For larger spaces, use equivalence classes
   and representative combinations, recording the selection rationale and
   residual risk. If using pairwise selection, state that it covers only two-way
   interactions; add known higher-order interactions explicitly. Cover each
   independently observable rejection with an isolated failing input, then
   selected multi-fault combinations when error precedence is specified.
   Critical permission, state-transition and recovery interactions remain
   explicit even when lower-risk inputs are sampled.
4. Map every required combination to complete Case/Oracle IDs or a gap with
   reason, owner and unblock condition. Record exact relevant values, independent
   preconditions and the expected outcome for each selected row. A row may reuse
   a Case only when that Case actually exercises its values and predicates.
   Covering every dimension value separately does not establish interaction
   coverage. Reconcile the matrix with the scope/Feature inventory on refinement
   so an added feature, role, state or branch cannot silently lose coverage.
5. Challenge each row's Oracle against a plausible wrong implementation.
   Establish the specific success or rejection outcome, and required unchanged
   state or recovery effects. Derive expected results from the reviewed contract
   and known fixture inputs, not the tested implementation or another output
   making the same claim. Capture before-action baselines for required
   unchanged-state assertions; repeating an operation proves idempotence only
   after the first result is independently checked.

When needed, keep the compact matrix in `## Combination coverage` before Cases, following
`assets/test-plan.template.md`. Record Feature/requirement/Journey IDs, dimensions
and values, constraints/selection rationale, combination-to-Case/Oracle links,
and gaps/exclusions with reasons and owners. Use existing stable IDs and the
existing coverage/clarification inventories; no separate mapping registry is
needed. Matrix metadata is review evidence, not an executable case declaration
or an automatically verified visualizer metric.

Allocate checks to the layer that can establish them: unit/component tests can
expand rule combinations cheaply, integration tests establish real boundaries,
and E2E cases establish critical user outcomes and cross-feature Journeys.
Existing lower-layer coverage can justify avoiding redundant E2E input variants,
but cannot replace a required UI interaction or end-to-end Oracle. Shared,
environment-independent behavior needs one representative check; multiply it
across environments only when their differences participate in the rule.

Complete planning means every in-scope requirement, relevant branch and critical
combination is accounted for, including visible gaps. Keep selected matrix rows,
authored Cases, semantically implemented Cases and native execution outcomes
separate, with explicit scope and denominators per `references/quality-gates.md`.
A matrix row count or code branch coverage percentage is not business coverage.

## State-machine exploration

When action history changes outcomes (e.g., `Closed -> Editing -> Validation error -> Editing -> Saved`),
model contract-backed transitions alongside Journeys before Cases and keep
uncovered transitions or setups as explicit gaps (a shorter path to `Saved` does
not prove error recovery).

## Case contract

Give every Case a stable unique ID, one tag (`@smoke`, `@edge`, `@negative`, `@exploratory`),
`<area> - <intent>` title agreeing with its primary Oracle, Journey and source/Decision
references, role, start state, fixture-owned data (or justified same-test baseline—never
live shared IDs/totals), feasible setup/cleanup (otherwise block generation, never
`.skip`/`.fixme`) and numbered steps each carrying at least one decidable `expect: O-*`
that rejects a plausible wrong behavior. Keep unresolved expectations in sibling
`pending-items.md` (`## Pending items`) with ID, question, affected IDs, owner,
criterion and `open`/`resolved` state—never inline inside `test-plan.md`.

## Markdown dialect and visualization

Follow `assets/test-plan.template.md` (`#### TC-001. <Area> - <Intent>. @smoke` with
numbered `**Steps:**` and `- expect: O-001: ...`):

- Put all metadata/tables **before `## Cases`** so numbered summaries are never
  parsed as Case steps; update `updated` only on actual edits and preserve retired IDs.
- Compare rendered output against authored IDs, steps and expectations: the
  renderer maps `@smoke -> P0`, `@edge/@negative -> P1`, `@exploratory -> P2`,
  and rejects duplicate Case IDs within a Test Module and zero-Case/nonstructured Plans
  (rendering alone does not satisfy P1-P8 in `references/quality-gates.md`).
