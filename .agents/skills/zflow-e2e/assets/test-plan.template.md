---
module: <module-name>
mode: plan-backed
updated: 2026-10-07
---

# Test Plan: <Feature or Module title>

<!-- Replace placeholders with reviewed consumer facts; see assets/examples/item-library/test-plan.example.md for a filled partial draft. -->

## Scope

- Goal: <business outcome under test>
- In: <in-scope features, roles and critical paths>
- Out: <explicitly excluded items with scope decision or domain constraint reason>
- Environment: <target runtime, auth role and isolated data setup>

## Sources

| Source          | Evidence snapshot                       | Version / retrieval state                |
| --------------- | --------------------------------------- | ---------------------------------------- |
| <S-001 kind/id> | `<package-relative snapshot or record>` | `<revision or unknown / passed|blocked>` |

Acquisition history: `.e2e-evidences/retrieval-logs/context-retrieval-log.md` (under `<package-root>/.e2e-evidences/`).
Record unresolved questions in optional sibling `pending-items.md` (`assets/pending-items.template.md`, never inline in `test-plan.md`); missing expectations, auth or data keep dependent Cases blocked.

## Feature map

| ID / feature / business outcome     | Entry / role           | Journeys / Cases / gaps                  | Sources   |
| ----------------------------------- | ---------------------- | ---------------------------------------- | --------- |
| <F-001 / Feature / Expected result> | <route/action; role>   | <J-001 / TC-001; or gap ID + owner>      | <S-001>   |

Discovery: `<checkpoint summary + observation journal path, or not-explored + reason>`.

## User journeys

### Journey J-001: <Journey title>

**Role:** <role>
**Start:** <precondition state>
**Path:** <entry -> action -> outcome>
**Branches:** <key positive, validation, permission or recovery branches>
**Checkpoints:** <cp-001 (entry), cp-002 (outcome/branch), or not-explored: reason>

| Branch          | Case     | Coverage and execution state             |
| --------------- | -------- | ---------------------------------------- |
| <branch intent> | <TC-001> | <Authored / verified / Gap: ID + reason> |

**Screenshots:** `<![alt](./e2e-assets/cp-001.png) (cp-001), or not-explored + reason>`

Coverage note: `<state no-interaction rationale when no combination matrix is required, or expand a rule-scoped combination coverage section before Cases when result-changing interactions exist; unknown interactions remain gaps>`.

## Data and execution prerequisites

| Risk / data             | Treatment                                           |
| ----------------------- | --------------------------------------------------- |
| <owned seed / role>     | <fixture/setup method, isolation and cleanup owner> |

## Verification recipe

- Launch/Doctor: <app root, adapter lookup and recipe source, preparation commands or healthy reuse, readiness/auth check, or exact blocker>
- Drive: <cwd, exact command/args, project/session, route and source-grounded handles>
- Evidence: <baseline, ordered action, resulting state and independent side-effect paths under `.e2e-evidences/`>
- Cleanup: <owned instance/record/scratch handles, teardown verification and surviving proof>
- Mode/boundary limits: <production-boundary mocks or dry-run/test-mode observed skips, if any>

## Cases

#### <Case-ID>. <Area> - <Observable user intent>. @<smoke|edge|negative|exploratory>

**Journey:** J-001 / <branch>
**Sources:** <S-001 section or D-001 decision>
**Role:** <role>
**Preconditions:** <independent start state and auth>
**Data:** <run-owned input values>
**Cleanup:** <owned teardown method>
**Failure:** <condition that invalidates the expectation>

**Steps:**

1. <concrete user action on named target>
   - expect: O-001: <decidable observable state>
2. <follow-up user action or reload check>
   - expect: O-002: <decidable persisted or rejected outcome>
