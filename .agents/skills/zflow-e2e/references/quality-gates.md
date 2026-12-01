# Artifact quality gates

Use these criteria for author self-checks; the independent Judge from
`shared/review.md` assesses each applicable **Quality Gate** at formal handoff.
A gate is an evidence-backed asset criterion, not a business Decision, a native Run
outcome or a fabricated automated score.
Persist the Judge's findings in `assets/quality-report.template.md` or an equivalent existing
project format. Evidence must point to concrete source sections, Case IDs,
assertions, diffs, or native artifacts, not "checked" or model confidence.
Load `shared/verification.md` when applying the Drive/proof/cleanup requirements.
P5 requires a concrete repo-grounded recipe; P8 includes planned proof paths and
any actual Explore evidence. G4 checks real commands/handles, G5 checks owned
teardown and surviving proof, G6 checks production-boundary mocks, and G7 checks
action/state/effect evidence, including observed dry-run/test-mode skips when
used. Missing capture/access remains a gap; a Plan recipe is not execution proof.

## Plan gates

| ID  | Gate                               | Required evidence                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Declared sources are accounted for | Every `sources` entry maps to a retrieval result, actual version or explicit unknown, and a readable snapshot/reference. No inaccessible source is silently dropped.                                                                                                                                                                                                                         |
| P2  | Requirements are grounded          | Each in-scope expectation has a stable Case/Oracle or existing requirement ID, role, acceptance predicate, source section/version, and confidence state. Record detail in Cases; no separate Requirements table is required. Observation and inference are labeled separately.                                                                                                               |
| P3  | Decisions are explicit             | Oracle-changing ambiguities/conflicts have a human decision or blocked cases. No guessed limits, role permissions, messages, ordering, or persistence semantics.                                                                                                                                                                                                                             |
| P4  | Coverage is bidirectional          | Each in-scope requirement, relevant journey branch and critical combination maps to actual Case/Oracle predicates or an explicit gap with reason/owner/unblock condition; every case maps back to a requirement or independently reviewed risk. Dimension-value coverage alone is insufficient.                                                                                              |
| P5  | Cases are executable descriptions  | Every case has independent preconditions/data, one coherent intent, title/Oracle agreement, concrete actions, at least one decidable source-backed `expect:` per step, failure conditions, and cleanup if needed.                                                                                                                                                                            |
| P6  | Risk selection is justified        | Critical journeys, applicable boundaries, negative paths, permissions, lifecycle/state transitions, and recovery are considered. Rule-scoped dimensions, constraints, combination selection and residual risks follow `references/test-plan-best-practices.md`. Exclusions and duplicate cases are justified; unknown or execution-blocked combinations remain gaps. No quota-driven filler. |
| P7  | Grammar and IDs are intact         | IDs are unique and stable; type tags are supported; parsed case count and IDs equal the authored inventory; no steps/expectations are silently lost.                                                                                                                                                                                                                                         |
| P8  | Review inputs are reproducible     | The current Plan and its referenced historical acquisition logs/snapshots are readable for review. Source and Decision references explain expectations; remote change tracking is not required. Unmapped/blocked work remains visible.                                                                                                                                                       |

## Generation gates

| ID  | Gate                                            | Required evidence                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Authority and scope are current                 | Current readable Plan with complete source-grounded Cases/Oracles. Selected/excluded IDs are explicit; unresolved meaning needs a scoped human Decision and missing essential data helpers blocks affected Cases, never generates skipped tests.                                                                                                                                                                                    |
| G2  | Confirmed convention and discovery precede code | Reused unchanged confirmed decisions or resolved missing/changed/conflicting conventions through inquiry; actual config, representative specs, fixtures, auth/data/cleanup, locators, runtime and output layout are recorded.                                                                                                                                                                                                       |
| G3  | Weak association and semantic review            | Current Plan versus actual working-tree Specs/helpers inspected before patching and rechecked afterward; per-Case gaps and unknowns recorded. IDs/titles are weak hints, no strong registry required. Preserve stronger compatible manual assertions; no weakened or implementation-derived expectations.                                                                                                                           |
| G4  | Selectors and interactions are justified        | A locator -> source/snapshot/state evidence mapping is present; no inline CSS locators in specs without recorded justification. Required UI actions stay UI actions; source-only selectors are labeled unverified.                                                                                                                                                                                                                  |
| G5  | Tests are independent and safe                  | Per-test preconditions, collision-safe owned data, scoped cleanup on failure, no dependence on order/retries or unrelated user data. Correct fixture/runtime admission.                                                                                                                                                                                                                                                             |
| G6  | Tests are idiomatic and diagnosable             | Native fixtures/auto-waiting/assertions, descriptive `test.step`, narrow helpers, no fixed sleeps, blanket catches, `.only`, newly introduced `.skip`/`.fixme`, or mock-as-E2E substitution.                                                                                                                                                                                                                                        |
| G7  | Native discovery and execution are honest       | Discovery finds intended declarations without duplicate staged tests. Validate changed behavior, shared callers and affected Projects under `shared/verification.md`; broaden for cross-cutting/unknown impact or explicit policy/request. Record actual outcomes/artifacts; unavailable required execution is `blocked`. No-op does not renew execution. Healing is at most **2 Heal Cycles** per handoff, not two native retries. |
| G8  | Changes are bounded and reviewable              | Local patches preserve unrelated/manual content, stable IDs and compatible assertions; target preimages rechecked before writes, overlapping conflicts explained. Retirements have explicit evidence. Config/dependency changes separately authorized; diffs and complete local inputs accompany each changed artifact.                                                                                                             |

## Status and stopping rules

- `passed`: concrete evidence satisfies the gate (distinguishing file inspection,
  discovery, browser observation and native execution).
- `failed`: demonstrated artifact defect; repair within scope and reassess.
- `blocked`: missing authority, evidence, tool, auth, environment, data or Decision;
  name affected Cases and exact unblock condition.
- **Scope Exclusion**: record inapplicable items as `exclusions: [{id, reason}]`
  outside `gates` and the denominator (never for missing authority, tools, auth,
  data or proof).

Challenge every Oracle against at least one plausible wrong implementation (e.g.,
a toast alone cannot prove persisted data, and a visible title cannot prove a
blocked mutation). The independent Judge (`shared/review.md`) runs the adversarial
pass; zero unresolved authoring defects may remain in an artifact claimed ready
for review, and failed native runs stay failed.

### Finding severities and 3-round P0/P1 auto-repair (`qualityLoop`)

Classify each authoring/gate defect in `findings` (`P0` | `P1` | `P2`, status `open` | `fixed` | `blocked`):

- **`P0` (Critical contract/evidence defect):** fabricated/contradicted Requirement or Oracle (`P1`-`P3`, `G1`, `G3`), tautological/missing expectation (`P5`, `G6`), broken Case grammar/duplicate IDs (`P7`), or skipped/mocked-out E2E/false execution claim (`G6`, `G7`).
- **`P1` (Major coverage/authoring/safety defect):** missing in-scope Feature/Journey/combination or checkpoint link (`P4`, `P6`, `P8`), unjustified inline CSS locator (`G4`), order/shared-state hazard (`G5`), or unguarded/out-of-scope patch (`G8`).
- **`P2` (Minor polish):** non-blocking readability/grouping refinements that preserve Oracles, coverage and safety (`P2` alone does not force a repair round).

In `plan` and `gen`, automatically repair open repairable `P0` and `P1` findings and re-verify affected scope with the isolated Judge for up to **3 repair rounds** (`qualityLoop: {stage, rounds, maxRounds: 3, status}`). Newly introduced `P0`/`P1` findings (`introducedInRound: 2` or `3`) share the same 3-round cap. External blockers (`blocked` missing Decision/auth/app) are not auto-repaired. If any `P0`/`P1` finding remains open after Round 3 (`rounds: 3`, `exhausted: true`), stop immediately, record `stoppedReason`, `findings` and `qualityLoop`, and report to the user instead of entering Round 4.

## Handoff contract

Report artifact paths/revisions, selected/covered/blocked Case IDs, source/Decision
gaps, gate statuses with evidence and next human decision. Keep denominators
explicit and separate across authored/mapped/blocked Cases and native tests/attempts.
Selected matrix rows are a separate planning inventory (not Case counts or
execution/branch coverage; visualizer type distributions are likewise not semantic
coverage, and CLI `status` checks only local structure per `shared/review.md`).
