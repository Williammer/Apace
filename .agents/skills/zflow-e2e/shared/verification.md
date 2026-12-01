# Launch, Doctor, Drive, proof and cleanup

Use for live Plan/Explore, generation, native Runs and Heal reproduction.
Record the source-grounded recipe and actual proof in existing observation/
Quality Review evidence; this is not another runner or business contract.

## Validate changed assets

Use existing lint/type checks and the smallest native selectors covering changed
behavior, shared-helper callers and affected Projects. Record the impact rationale
and actual command/scope/results; no impact engine or per-Case ledger is required.
Escalate to broader/full regression for config, auth, global fixture, isolation or
cross-cutting changes, unknown impact, consumer policy or an explicit user request.
A local diff alone does not require the full suite. Missing selected validation
stays blocked/unverified; a related-test pass is not a whole-suite or whole-product
pass. A no-op never renews execution.

## Launch: adapter-first local preparation

Before asking the user to prepare an app manually, check its supported local path.
Requested local live work includes routine preparation within the agreed target
and scope when an adapter matches; do not ask who prepares the app before lookup. Explicit
user-managed, remote and source-only targets follow the boundaries below.

1. Probe the intended target. Reuse a matching healthy instance after Doctor;
   record its existing owner, not run-created ownership.
2. Find the app root, not the E2E test package. Read `package.json.name` or native
   identity in `project.desc` / `settings.gradle.kts`; check the installed zflow
   adapter registry or supported-project docs and the matching adapter's recipe.
   `zf --help` or generic script fallback is not proof of an adapter match.
3. When matched, run only the needed steps from the app root: `zf install` for
   missing dependencies, `zf build` only if the recipe requires it, and `zf dev`
   or the documented start command. Reuse confirmed service/environment options;
   ask only for genuinely missing values or permissions, never invent prompt answers.
   Retain command/results and owned process/teardown handles; require actual readiness
   and Doctor before driving.
4. Without a matching adapter, **Plan must ask** using the host's Inquire tool:
   1. **manual install & up and running**: the user prepares the app; wait for
      their readiness handoff, then run read-only Doctor. No Agent preparation.
   2. **setup based on consumer's documented script**: the Agent may inspect
      `AGENTS.md`, README and `package.json`, then use the documented recipe
      within scope.

   Wait for the user's choice before any install, build, start or restart.
   Finding a documented script is not consent to run it. Record the choice and
   preparation ownership in existing observation/quality evidence.
   Outside Plan, inspect the consumer's documented local scripts and use a
   supported recipe within scope. If the selected Agent recipe is unavailable,
   unsafe or unsuccessful, report the lookup/attempt and exact blocker, then
   ask only for the missing help.

Inspect adapter side effects and preserve manual edits. Allow only documented
adapter-managed development adjustments, retaining preimages and restoring this
round's changes; do not hand-edit product code or install a new test stack to
force startup. New environments, credentials and broader side effects still need
their own authorization.

Before Plan's first live Explore or Heal reproduction, read `e2e-module.yaml`,
consumer scripts/config and the failed Run when applicable. Bind cwd, build/start
command, environment, the app URL selected under `shared/source-evidence.md`,
native baseURL/auth origin and the Plan's readiness predicate.
During Heal preserve state/logs before changes and disclose any failed-build/
environment deviation. Missing prerequisites or required product edits block driving.

| Target/preparation           | Action                                                                                                                                                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explicitly user-prepared app | Honor the user's handoff/no-start instruction; this does not install, build, start or restart it. If unavailable, report the blocker and wait for the user or an explicit owner change |
| Agent-prepared local app     | Apply the adapter-first recipe above, retain process/teardown handles and await actual ready log/response/prompt                                                                       |
| Authorized matching instance | Reuse after Doctor; do not restart or take teardown ownership                                                                                                                          |
| Remote app                   | Verify the authorized target and any approved proxy/mapping, not an unrelated local server                                                                                             |
| CLI/TUI                      | Build/install as required, verify the executable, start each drive in an isolated process/PTY; align any declared service endpoint, no idle server required                            |

Record actual preparation ownership independently of Session Policy. For a borrowed
browser, verify actual Context/origin and intended identity/role read-only;
no browser restart, session replacement, managed auth or cookie/storage export.
Use authorized pages/effects only; leave the user's browser, existing tabs and
session intact. Close only owned pages and disconnect the Agent's connection.
Separate test-only Chrome is owned only if created here; use confirmed auth.
Never fall back between these modes without confirmation or silently change
URL/port/manifest to fit a different app.

## Doctor: read-only readiness

Choose a repo-grounded probe for applicable process/executable health, expected
version/build, endpoint/port ownership, intended identity/role and the Plan's readiness predicate.
An answering port alone is insufficient. Check local ownership against recorded
handles; record the boundary for remote/borrowed targets. Doctor does not log in,
seed, restart or mutate state; approved auth preparation is separate.

Require Doctor before first drive/reproduction and each fresh CLI/TUI session.
Repeat after failed/surprising actions, rebuild/restart or target/session changes.
For a wedged UI, reset owned state or relaunch within scope and recheck.
Persist command, redacted result and target identity; link from the Review.
Failure/missing checks blocks driving, not independent retained-artifact analysis.
Clean run-created residue after failed Launch/Doctor without deleting proof.

## Drive: execute the actual user path

Bind cwd, exact entry command/arguments or route/action target, runtime/Project/
session, role/data and observable readiness. Read scripts/help, fixtures, relevant
source or fresh snapshots; cite the file/section/state grounding each handle.
Keep secrets out of commands; templates/fictional selectors are not runnable proof.

Prefer accessible roles/names, ARIA labels, owned data attributes, exact CLI
prompts/routes and existing helpers. Justify unavoidable positional interaction
with observed state; it is not durable. Mark source-only handles unverified.
Keep recipes outside numbered Plan Case steps to avoid parser absorption.

Navigate/submit through the real UI or invoke the actual CLI and prompts.
Internal setters, test-only endpoints and direct calls to the behavior under
test cannot prove that user path. Authorized fixtures may establish unrelated
prerequisites or remove owned state, not perform the action being verified.

Mocks may isolate an existing production external boundary within authorization.
Name mocked effects, preserve/prove the path up to that boundary and verify
calls/results; do not claim live integration/delivery beyond it or add a test-only
bypass for green.

For dry-run/test mode, inspect promised skipped effects and start before/after
observation before execution, including failures. Check applicable file contents,
Git refs/worktree, network and browser/process creation. Report observed and
unobservable effects; the mode name/exit code is not safety proof. Block effects
outside authorization. At mocked boundaries, report attempted calls without
claiming live absence or delivery.

## Evidence: action, state and independent effects

For each exercised Case/Oracle retain initial state/baseline, ordered action/
command with target, sanitized input, time and result/exit, resulting state and
independent effect checks. Capture key mutations/failures before cleanup. A final
screenshot cannot prove causation.

Observe relevant file bytes/path, owned-ID rows, message/receipt, download bytes
or Git refs independently of the action and correlate the same Case/run-owned
identity. Toasts/mock acknowledgements do not prove persistence/delivery.
Negative/dry-run checks compare baseline and requests/effects; unavailable
side-effect access leaves the Oracle unverified.

| Activity   | Package-relative ephemeral proof (`<package-root>/.e2e-evidences/`)                                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explore    | `.e2e-evidences/explore/<explore-id>/index.json` and `checkpoints/` (materialized to `<plan-dir>/e2e-assets/` on publish); journal at `.e2e-evidences/retrieval-logs/app-observations/`  |
| Native Run | `.e2e-evidences/run/` logs/results/attachments; extra observations in `verification.md` or native attachments                                                                            |
| Heal       | `.e2e-evidences/heal/<round-id>.md`, linked to incident/reproduction Runs                                                                                                                |

Link recipe, Case/Oracle IDs and exact proof files from the existing Quality
Review. Distinguish planned, inspected, observed and natively executed.
Preserve supported attachments before native output overwrite; retention cannot
create missing capture. Never fabricate/edit native records. Honor redaction,
access and `references/cdp.md` capture restrictions; disclose unsupported gaps.

## Cleanup: owned resources, retained proof

Register ownership immediately: process/PID/children and teardown handle,
browser/Context/page, container, record IDs and scratch paths. Reused servers,
borrowed Contexts and shared data are not teardown-owned. Separate scratch from proof.

Use fixture teardown/`finally` on success, failure and cancellation, including
partial creation. Signal only owned recorded process handles/IDs after ownership
checks, never process-name killing, broad `pkill`/`killall` or whoever occupies a
port. Close only created pages; remove only owned records/scratch. Tolerate
documented already-absent states without hiding other errors.

Save proof first; record teardown and verify owned processes stopped and scratch/
data disappeared through appropriate observations. Preserve original failures;
report cleanup failures and residual IDs. Cleanup never removes
`.e2e-evidences/` or linked proof; verify evidence remains readable afterward.
Retention-policy deletion requires separate authorization.
