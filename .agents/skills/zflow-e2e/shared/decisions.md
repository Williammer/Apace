# Decisions

Each **Decision** resolves a scoped ambiguity, conflict or scope question with a
human-confirmed rule, not a guess or unanswered question. Record business
Decisions in the Plan body itself; do not keep a parallel decision log that can
drift away from the current Plan.

## How to record a decision

- Give every decision a stable `D-*` ID next to the requirement or case it
  affects, and write the resolved rule into the affected body text. A decision
  that only lives in a table footnote is not applied.
- Each entry names: the question, the affected scope (requirements, journeys,
  cases), the resolution, and the human source of the answer.
- Rewrite the affected text to the resolved behavior. A later reader must not
  need the decision history to understand the contract.
- Unresolved items are not decisions. Record them in sibling `pending-items.md`
  (`assets/pending-items.template.md`, never inline `## Pending items` in `test-plan.md`)
  with the exact question, affected cases, and owner, or mark the affected cases blocked.
  Do not resolve them silently.

## Decisions that must be explicit

- **Authoring convention**: before `gen` writes code, record the authoring convention
  choice — page objects/POM versus flat specs, locator style, spec
  layout, and naming — from the confirmed consumer convention or a necessary
  inquiry (when the repo has none, propose the POM defaults in `assets/convention.md`
  for user confirmation or override). Reuse unchanged confirmed choices; discoveries
  alone need confirmation. Keep this profile and its confirmation/evidence in the
  existing quality review, preserving it across plan/gen/maintain updates. Gen does
  not edit the Plan just to record a code-style choice. Never inherit the worked example's convention.
- Expected-result conflicts between sources, role permissions, ordering, and
  persistence semantics: a human decision or blocked cases (gate P3).
- Scope exclusions, deferred risks, and data/seeding ownership.
- Session Policy, live Explore authorization, and resolved `explore.tool` recorded in `e2e-module.yaml`.

## Pending items and confirmation

Questions that need a later human answer are recorded, not dropped: add them to
sibling `pending-items.md`, keep dependent Cases visibly blocked, and Record and confirm
later in a follow-up review. Unresolved obligations remain in the required
inventory; unknown Oracles or unavailable auth/data are not exclusions.
Exclusions require a separate explicit scope decision or supported domain
constraint, with its reason recorded. Re-confirmation is required when a pending
resolution changes a previously confirmed Oracle.
