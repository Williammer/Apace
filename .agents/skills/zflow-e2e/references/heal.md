# Scene: heal

Load `shared/assets.md`, `shared/oracle.md`, `shared/review.md`, `shared/tools.md`,
`references/status.md`, `references/report.md` and `references/trace.md`.
Load execution/style guidance at reproduction/repair, not to inspect retained files.

## Contract

- **Input:** the requested failed **Run**, its exact **Test Attempts** and reviewed
  Case/Oracle.
- **Write:** evidence-backed test/fixture/setup patches, immutable round diagnosis
  and the current round's derived **Quality Review** summary. Product discrepancies
  remain **Findings**; no product edits, weaker Oracles or UI-to-HTTP substitution.
- **Budget:** At most **2 Heal Cycles** per handoff; each is patch plus native
  validation, not a retry or evidence query. Do not auto-start Heal from a
  standalone `zf e2e run` failure.

## Workflow

### 1. Bind the failed Run

Run `zf e2e status -m <module> --json`; resolve the requested failure, not blindly
`lastRun`. Use `module.failedAttempts` (`testId`, `title`, `file`, `line`, `project`,
`repeatEachIndex`, `retry`, `errorFirstLine`, `tracePath`) to locate terminal
failures quickly alongside the retained record, command, runtime/session,
browser/version, asset revision, fixtures and artifact paths. Compare failed versus current
working-tree versions before attributing failure to current code.

Read `nativeResultFile`; join `results.id` to `tests.id` for file/title/project.
Identify each Test Attempt by
`runId + native testId + project + repeatEachIndex + retry`.
`retry=0` is original within its repetition; missing older repetition metadata
remains `unknown`, never merged into an invented identity. Read every retained
attempt's status, `expectedStatus`, annotations, errors and attachments separately.
A passing retry is flaky, not a validated repair; interpret skipped/interrupted/
expected-failure results explicitly.

### 2. Inspect retained evidence progressively

Drill down through the single-slot `.e2e-evidences/run/` artifacts in order (confirming
the same failed run and Test Attempt before attributing evidence):

1. `record.json` and `nativeResultFile` (`execution.json`): failed step `observations`,
   `errors`, retry history and retained `attachments` paths; check HTML availability
   via `zf e2e report -m <module> --json` (opening via `zf e2e report -m <module>` when needed).
2. `error-context.md` (and failure screenshots): native ARIA page snapshot and DOM
   assertion state at failure time.
3. `trace.zip` via `references/trace.md` (`zf e2e trace --help`) for action timeline,
   network requests and console logs, then `execution.log` for runner/hook output:

```bash
zf e2e trace open <trace.zip> -m <module>
```

Opening a viewer is not evidence of inspection: record observed errors/actions,
console, requests and snapshot/screenshot IDs. Record missing artifacts or
inaccessible viewers without substituting unrelated traces or exporting sensitive
data. `on-first-retry` omits original failures (use authorized `retain-on-failure`
or bounded `on`, respecting `references/cdp.md` attach-current capture bans);
corroborate teardown-time `error-context.md`/screenshots with action timestamps,
and stop at the browser boundary unless backend logs are authorized.

### 3. Establish the causal hypothesis

Compare expected Oracle versus actual behavior along the setup/auth/navigation/data/action
timeline to locate the earliest evidenced deviation (`undetermined` when unproven).
Maintain a hypothesis ledger—mechanism, predicted observation, supporting evidence,
counterevidence, discriminating experiment and `supported`/`refuted`/`unknown`—before
patching:

| Provisional cause                                 | Allowed next action                                                        |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| Evidenced test-owned locator/fixture/setup defect | Minimal authorized test repair                                             |
| Changed Requirement/expected result               | Update the source-grounded Plan; scoped human Decision for unknown meaning |
| Product violates the source-grounded Oracle       | Finding; preserve failure and Oracle                                       |
| External environment/auth/data failure            | Block with restore condition                                               |
| Insufficient evidence                             | Gather discriminating evidence or hand off blocked                         |

Causal classification does not itself grant repair permission.

### 4. Reproduce only as needed

Before live diagnosis, load `shared/verification.md` and execute **Launch -> Doctor**
against the failed runtime and selected app URL. Preserve state/logs before rebuild/
restart; record readiness, ownership, teardown and diagnostic changes. A CLI/TUI
needs a runnable build and isolated drive session. Failed preflight blocks
driving, not independent retained-artifact analysis. Repeat Doctor after failed/
surprising behavior, restart or target change; clean failed-preflight residue.

For interactive tools, load `shared/mcp-tools.md` and applicable
`references/cdp.md`/`shared/auth.md`. Reuse recorded `module.explore` (`explore.tool`)
or auto-bind per `shared/project-context.md`; ask only if live session authorization
is unset. Inspect the failing state on the exact test/location via
`npx --no-install playwright test <spec>:<line> --project=<project> --debug=cli` +
`playwright-cli attach <tw-...>` (or targeted `playwright-cli` / `agent-browser`
inspection, or an explicitly bound session debugger), using fresh snapshots and
console/network observations. Missing tools never justify invented evidence or bypassing
session/capture restrictions.

Use the smallest faithful reproduction. Preserve app/source/config revision,
browser/version, headless/session/auth/data, workers/order/shard, fixtures and
timeouts; record unknowns and every deviation. Order/concurrency failures may
require surrounding tests. `--debug=cli` (and any bound debugger) changes workers/timeouts and disables
reporters: its pass is diagnostic, not original-condition acceptance.
Change one suspected factor at a time or justify interacting-factor comparisons.

### 5. Patch and validate within budget

For a supported, authorized test-owned defect, load `references/test-case-style.md`
and apply `shared/review.md` preimage guards. Explain the mechanism, smallest
patch, predicted effect, affected tests and unchanged Oracle. Preserve assertions,
UI interactions, roles and business preconditions; seed/mocks/flags/project changes
can weaken intent even when assertion text is unchanged.

Re-run the precise affected test under original execution conditions with
`zf e2e run` or the authorized native command. Check related tests when shared
helpers/isolation/order are implicated. Apply the shared Drive/proof/cleanup
contract, including dry-run effect observation and readable evidence after teardown.
Preserve all before/after attempts and native outcomes.

One patched pass is not causal proof. Choose a bounded repeat budget from risk
and observed frequency; disclose remaining uncertainty. Stop after two unsuccessful
Heal Cycles, revise the hypothesis and hand off; never retry until green.
State confidence as observed/corroborated/reproduced/intervention-supported/
validated, with unresolved alternatives.

## Handoff

Use the independent Judge in `shared/review.md` to challenge the diagnosis,
unchanged Oracle, repair and validation claims. Retain the actual invocation/raw
verdict; missing isolation blocks review, never permits author self-judging.
Before updating the summary, archive this round's diagnosis at a unique
`<package-root>/.e2e-evidences/heal/<round-id>.md`; never overwrite earlier `heal/<round-id>.md` rounds (only an authorized validation
`zf e2e run` refreshes the single-slot `run/` directory). Include incident/attempt identities, Oracle versus actual,
earliest deviation, ledger, experiments/environment deltas, patch, validation,
confidence, cleanup and remaining uncertainty.

At `<package-root>/.e2e-evidences/e2e-quality-review.md`, follow `shared/review.md`:
update only this round's `heal.attempts`/`maxAttempts`, `stoppedReason`,
Case/Oracle repair or Finding outcomes and next actions, then fill missing metadata
via `zf e2e review sync -m <module> --apply --json` after preview. Explicit Run
bindings and evidence changes follow `shared/review.md`; existing fingerprints
are verified, not refreshed. Budget fields count
Heal Cycles, not Test Attempts. Preserve unrelated sections; qualify invalidated
Plan-Spec claims instead of refreshing them without inspection.

Separate validated repair, flaky/unresolved, product Finding and blocked results.
Report actual native outcome, evidence/patch paths and reviewer/unblock decision.
Preventive suggestions need a Finding, owner and effectiveness check, not automatic
out-of-scope changes. Hand patches to human code review; no commit/PR unless
requested, and no unsupported changes to business expectations.
