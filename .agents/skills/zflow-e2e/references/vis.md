# Scene: vis

Load `shared/assets.md`; for Module record diagnostics, see
[Local record checks](../shared/review.md#local-record-checks).

## Goal

Render discoverable **Test Module** **Test Plan** files (or one scoped Module via
`-m`), optional sibling `pending-items.md`, and durable `e2e-assets/` storyboard
screenshots into one portable HTML. Incomplete Plans can also be displayed.
`vis` renders self-contained durable Module assets without reading **Quality Review**
or `.e2e-evidences/`; request `/zflow-e2e:maintain` to inspect and reconcile
existing Plans/Cases/Specs with source and live behavior.

## Workflow

1. Run `zf e2e vis [-m <module>]` from the
   repository; Plan discovery follows `shared/assets.md`. Conflicting contracts,
   inline `## Pending items` inside `test-plan.md`, or an invalid targeted Module
   block rendering (leaving previous HTML intact) rather than authorizing Plan rewrites.
2. Inspect `.zflow-e2e/vis.html` when a browser/webview is available: Module
   navigation, Feature map, User journeys with `e2e-assets/` storyboards, Cases
   table, and `pending-items.md` gaps; report if visual inspection was skipped.
3. Hand off the HTML path and asset limitations. Apply the shared local record
   checks where Module anchors exist (`missing` anchors limit CLI diagnostics,
   not draft rendering). Do not launch a Judge.

vis does not inspect source semantics, write quality reviews (or read them), run tests,
retrieve sources or invoke maintain automatically; HTML and current excerpts do
not prove semantic alignment or execution.

## Rendering

```bash
zf e2e vis [-m <module>] # or --json
```

Output is always `<repo>/.zflow-e2e/vis.html` (no custom output-path flag).

- Without `-m`, renders all discoverable Plans (explicit `plan.kind: test-plan` /
  `plan.path` or conventional `test-plan.md`, including unanchored drafts) and
  isolates broken sibling drafts into `blocked / draft invalid` cards when at
  least one valid Module exists; with `-m <module>` (or when zero valid Modules
  exist), invalid input fails explicitly.
- Reads only self-contained durable files beside each Plan: `test-plan.md`,
  optional sibling `pending-items.md`, and sibling `e2e-assets/` (embedding
  PNG/JPEG/WebP checkpoints referenced via `![alt](./e2e-assets/...)` or
  auto-resolved `./e2e-assets/<checkpoint-id>.<ext>`, and surfacing missing
  images as explicit capture gaps). Materializing Explore captures into
  `e2e-assets/` is an explicit write via `zf e2e explore publish <id> -m <module> --apply`;
  rendering never mutates Module or evidence files.

## Input dialect and limits

See `references/test-plan-best-practices.md` (`#### <id>. <Area> - <Title>. @<smoke|edge|negative|exploratory>`
with numbered steps and `- expect:`). Duplicate Case IDs within a Module and
zero-case/nonstructured Plans are rejected; cross-Module IDs remain independent.
