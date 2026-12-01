# Plan-Spec analysis contract

Load before plan/gen modifies existing artifacts and when maintain inspects or
updates semantic analysis. maintain owns incremental maintenance; plan/gen reuse
this inspection procedure within authoring, without invoking a full maintenance
live pass. vis only renders the recorded results. Maintain this
section in the Module's existing quality-review Markdown, preserving unrelated
gates, native Run evidence and questions.
Author inspection is provisional evidence; only the independent Judge in
`shared/review.md` supplies final semantic assessments for the recorded table.

## Semantic inspection

1. Read the full current Plan at the bound path and state its revision and
   source/Decision basis. Obtain exact Module-relative `Spec` paths, `Line`
   numbers, `titlePath` and `projects` via `zf e2e run -m <module> --list --json`
   (`data.declarations`) instead of counting file lines manually, then read the
   working-tree Spec bodies, fixtures/helpers and uncommitted/manual edits.
   Rebase declaration paths from the Module root to the selected package root
   when recording `Spec` in the Quality Review (`shared/review.md`).
   Use Case IDs, titles and comments only to locate candidate associations.
2. Compare every in-scope Case's role, preconditions, selected combination values,
   actions, data, cleanup and all Oracles
   with actual code, including negative/persistence checks. Trace helpers and
   shared callers; an unread or unresolved dynamic implementation is blocked. Record
   concrete line/assertion evidence and a plausible wrong behavior each Oracle
   would reject; a success message cannot stand in for amount or persistence.
   Where several declarations jointly satisfy a Case, cite each contribution and
   the supporting declarations. Partial predicate/role evidence alone cannot
   establish complete Case alignment or current live execution.
3. Check both directions: each Case has a `passed`/`failed`/`blocked` assessment;
   each actual declaration has associations or a stated lack of association.
   Preserve independently legitimate and stronger compatible
   manual tests. Missing Cases in titles are not deletion/retirement evidence.
   Record Cases with no declarations in `## Traceability and gaps`, not invented
   rows in the declaration table below. State omitted scope for partial analysis.
   Also reconcile the scoped requirements/branches, reviewed risks and selected
   combinations with Case/Oracle coverage or explicit gaps, including obligations
   with no Feature link. Feature/Spec inventory alone cannot establish coverage.
4. Plan/gen/maintain records proposed create/update/retain/retire actions separately
   from assessment results in `## Incremental reconciliation` before patching.
   Retirement needs explicit scope/replacement evidence and authorization;
   missing prerequisites block the dependent work, not a new action type.
   After edits, repeat inspection for changed Cases and every helper/caller whose
   semantics changed, then update the derived analysis before rendering.
   Reuse Git diff and existing evidence; no Spec-consumption version ledger or
   strong mapping registry is needed. Validate related tests/Projects after code
   changes; escalate by impact under `shared/verification.md`, not every diff.

The current Plan and current Specs determine remaining work. Git history and diff
explain changes; a prior summary alone cannot show unimplemented older rules.

## Recorded declaration inventory

```markdown
## Plan-Spec analysis

- Implementation result: passed
- Analyzed at: <actual ISO timestamp>
- Limitation: <Plan revision, source/Decision basis and scope or uncertainty>

| Test ID | Spec              | Line | Title                    | Plan Cases | Assessment | Evidence / gap                                                         | Exclusion reason |
| ------- | ----------------- | ---- | ------------------------ | ---------- | ---------- | ---------------------------------------------------------------------- | ---------------- |
| S1      | e2e/items.spec.ts | 12   | TC-001 lists owned items | TC-001     | passed     | Lines 12-29 assert names, ownership and persisted count against O-001. |                  |
```

Replace the example with actual declarations (`Spec` package-relative, `Line` positive,
`Test ID` unique in Module, literal pipes escaped as `\|`, `Plan Cases` comma-separated
or `none`; many-to-many associations allowed, and missing association alone never
authorizes deletion):

| Row / scoped state  | Criterion                                                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `passed`            | Nonempty assessed inventory (and associated Plan IDs on row) where concrete code/assertion evidence supports every Oracle; no failed/blocked items in scope |
| `failed`            | Associated Plan IDs where code demonstrates a missing/weakened Oracle or confirmed absence of required Specs                                   |
| `blocked`           | Missing analysis, unread/unsafe Spec source, unresolved dynamic helpers, or absent Plan references                                             |
| **Scope Exclusion** | Leave `Assessment` empty and fill `Exclusion reason` with an evidence-backed scope boundary (never for missing source, runtime, auth or proof) |

Rerun affected semantic inspection and Judge review after Plan/Spec edits (`shared/review.md`).
