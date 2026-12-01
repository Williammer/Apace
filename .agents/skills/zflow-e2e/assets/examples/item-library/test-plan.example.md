---
module: item-library
mode: plan-backed
updated: 2026-10-07
---

# Test Plan: Item library

**Fictional partial draft. Not retrieved, generated or executed.**

Bundled source paths below are relative to this Skill's root; consumer Modules use
Module-relative evidence paths.

## Scope

- Goal: Editors can open item creation, receive required-title validation and create an item.
- In: Form entry, empty-title rejection, creation persistence.
- Out: Publish workflow, other roles, duplicates, title-length limits and responsive behavior; no sufficient requirements supplied.
- Environment: Authorized isolated test workspace; editor auth and owned-data fixtures required.
- Mode / completeness: Plan-backed / partial illustrative draft with explicit gaps.
- Creation remains a visible coverage gap until `C-001` and `DATA-001` resolve.

## Sources

| Source       | Evidence snapshot                                                                                             | Simulated version / state                     |
| ------------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| S-001 ticket | `assets/examples/item-library/.e2e-evidences/retrieval-logs/ticket_resources/APP-101-example-r1.md`           | example-r1 / simulated passed                 |
| S-002 design | `assets/examples/item-library/.e2e-evidences/retrieval-logs/figma_resources/library-node-12-34-example-r2.md` | example-r2 / simulated passed for form states |

Acquisition history: `assets/examples/item-library/.e2e-evidences/retrieval-logs/context-retrieval-log.md`.
Unresolved questions and setup gaps (`C-001`, `DATA-001`) live in sibling `pending-items.example.md` (`pending-items.md` in consumer Modules).

## Feature map

| ID / feature / business outcome                            | Entry / role                        | Journeys / Cases / gaps                                                                   | Sources      |
| ---------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- | ------------ |
| F-001 / Item creation / Editor adds an item to the library | Item library -> Create item; editor | J-001 / TC-001, TC-002; creation gap C-001 (product reviewer), DATA-001 (test maintainer) | S-001, S-002 |

Discovery: not-explored; fictional source-only draft.

## User journeys

### Journey J-001: Create an item

**Role:** editor
**Start:** Authorized isolated Item library
**Path:** Library -> creation form -> validation rejection or successful creation
**Branches:** Open form; empty title -> field error; valid title -> persistence decision pending

| Branch                | Case   | Coverage and execution state                            |
| --------------------- | ------ | ------------------------------------------------------- |
| Open form             | TC-001 | Authored; actual evidence/review/setup still required   |
| Empty-title rejection | TC-002 | Authored; actual evidence/review/setup still required   |
| Successful creation   | None   | Gap: C-001 and DATA-001; no placeholder executable case |

**Screenshots:** not-explored; no real captures in this fictional draft.

Coverage note: two branches have authored Cases; creation remains blocked by
C-001 and DATA-001. No result-changing interactions are specified, so no
combination matrix is required. Unknown interactions remain gaps. Expand a
rule-scoped matrix only when justified.
Authored Cases, observations and native execution remain separate facts.

## Data and execution prerequisites

| Risk / data                        | Treatment                                                                                                       |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Critical creation journey          | Gap explicitly retained until persistence is decided                                                            |
| Required-field negative path       | TC-002                                                                                                          |
| Empty library setup                | Isolated authorized fixture needed; do not borrow shared records                                                |
| Boundary/role/concurrency/recovery | Not specified; excluded here, not asserted as covered                                                           |
| Mutations and cleanup              | No submission of valid data; if a defect unexpectedly creates a record, owned-workspace teardown must remove it |

## Verification recipe

- Launch/Doctor: app root, adapter lookup and recipe source, needed preparation
  commands/results or healthy-instance reuse, or exact blocker before manual
  handoff; source-only draft has no executed preflight.
- Drive: consumer cwd, exact entry/test commands, project/session/readiness,
  route and stable handles with source references; currently blocked by DATA-001.
- Evidence: Case/Oracle baseline, ordered action, resulting state and independent
  side-effect observations under `.e2e-evidences/explore/` or `.e2e-evidences/run/`.
- Cleanup: owned instance/record/scratch handles and teardown check; evidence
  directories remain outside cleanup.
- Mode/boundary limits: no inspected dry-run mode or production-boundary mocks.

## Cases

#### TC-001. Items - Open the creation form. @edge

**Journey:** J-001 / open form
**Sources:** S-001 Parent AC1; S-002 Form / source-stated in this fiction
**Role:** editor
**Preconditions:** Independently initialized isolated library and authorized editor; DATA-001 currently blocks execution.
**Data:** No existing item required.
**Cleanup:** Close only this test's dialog/page; consumer fixture releases its workspace.
**Failure:** Required form controls are absent or the creation dialog does not open.

**Steps:**

1. Open Item library as the editor.
   - expect: O-001: The Item library heading and Create item action are visible.
2. Activate Create item.
   - expect: O-002: The Create item dialog contains a Title field.
   - expect: O-003: Create and Cancel actions are visible inside that dialog.

#### TC-002. Items - Reject an empty title. @negative

**Journey:** J-001 / empty-title rejection
**Sources:** S-001 APP-102 AC1; S-002 Empty submission / source-stated in this fiction
**Role:** editor
**Preconditions:** Independent empty isolated library and authorized editor; no dependency on TC-001; DATA-001 currently blocks execution.
**Data:** Empty Title.
**Cleanup:** Consumer fixture closes the page and removes only this test's owned workspace/records, including after unexpected creation.
**Failure:** Empty input completes creation or does not produce the required field error.

**Steps:**

1. Open Item library and activate Create item.
   - expect: O-004: The Create item dialog is visible with an empty Title.
2. Submit Create without entering a title.
   - expect: O-005: A required-title error is visible at the Title field.
   - expect: O-006: The Create item dialog remains open with Title empty.
3. Activate Cancel and reload Item library.
   - expect: O-007: The isolated library still contains no items, matching its empty fixture state.
