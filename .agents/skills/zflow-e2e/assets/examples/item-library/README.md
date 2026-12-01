# Worked example: item library

All names, requirements, URLs, revisions, timestamps and retrieval outcomes here
are **fictional**. No external source, browser or native test was accessed to
produce these example artifacts. They demonstrate shape and traceability, not
business defaults, real evidence, or a verified Module. Follow
`shared/source-evidence.md` for canonical provenance rules.

Read in this order:

- `e2e-module.example.yaml`: manifest inventory using the existing CLI schema.
- `.e2e-evidences/retrieval-logs/context-retrieval-log.md`: simulated acquisition sequence,
  source states, artifacts and exploration decision.
- `.e2e-evidences/retrieval-logs/ticket_resources/APP-101-example-r1.md`: parent/child acceptance
  criteria retained separately from interpretation.
- `.e2e-evidences/retrieval-logs/figma_resources/library-node-12-34-example-r2.md`: scoped design
  context, relevant visual-state description and its limits.
- `test-plan.example.md` ([open example](test-plan.example.md); blank skeleton at
  [test-plan.template.md](../../test-plan.template.md)): the worked partial Plan
  with explicit gaps and independent source-backed cases.
- `pending-items.example.md` ([open example](pending-items.example.md); blank skeleton at
  [pending-items.template.md](../../pending-items.template.md)): sibling unresolved
  decisions and prerequisite blockers (`C-001`, `DATA-001`) kept outside `test-plan.md`.

The files intentionally use `e2e-module.example.yaml` and `test-plan.example.md`,
not canonical Module filenames, so installing this Skill does not make the
example discoverable as a real Test Module. When adapting, create the real
`e2e-module.yaml`/`test-plan.md` from `assets/e2e-module.template.yaml` and
`assets/test-plan.template.md` only in the chosen consumer Module and replace all
fictional inputs. Adjust `specs.dir` to the consumer's existing native test layout.

The example shows two complete known-behavior cases and a **blocked** persistence
branch. It is therefore a partial draft, not a complete ready-for-review plan.
Do not generate a placeholder, skip or fixme for the blocked branch. Resolve its
question through a scoped human Decision and satisfy real data prerequisites
before generating the affected branch. A requested Gen can implement the complete
source-grounded Cases independently after replacing fictional inputs.
