# Review and guarded updates

## Current Test Plan

Resolve the Module's Plan under `shared/assets.md` and read its current
Requirements, Decisions, Cases and Oracles. An explicit Gen request may implement
complete source-grounded Cases from that Plan. Unknown or conflicting business
expectations require a scoped human Decision; block only dependent Cases.

On every Plan edit, update `updated`; a no-op preserves Plan bytes and `updated`.
The timestamp is a reading aid, not evidence of semantic consistency or execution.
Use the current content and Git diff to understand changes. Immediately before
dependent Spec writes, recheck the Plan and re-inspect affected Cases if it changed.
Operational-only edits do not require a separate workflow transition.

Specs and patches use the consumer's normal human code review and CI.
Source-consumption time, source revision and native execution time remain separate facts.
Plan authorship alone grants no app-data effects, Git delivery or publication
permission. Requested local live work uses bounded preparation in `shared/verification.md`.

## Guarded writes

Before patching Plan/Spec/helper or Quality Review, retain current bytes/digest;
immediately before writing, compare the target again. On change, reread and
reconcile against the new preimage. Explain overlapping rule/assertion conflicts
and block only those edits; never overwrite concurrent work.
Create a file only if its authorized path remains absent.

Apply staged changes only when authorized. Recheck/review the actual canonical
Plan after moves/copies; moving files does not protect preimages.
Keep staged Specs outside normal discovery to avoid duplicate executable tests.

## Shared Quality Review updates

For plan/gen/maintain/heal, update the single-slot **Quality Review** at
`<package-root>/.e2e-evidences/e2e-quality-review.md` (when switching `module`,
preserve or re-baseline module-scoped metadata cleanly), never under `plan/`, a
Module directory, or `.zflow-e2e`. Create from `assets/quality-report.template.md`
only when absent. Do not replace a same-Module Review with the template.

All local file references in the Review (`artifactPath`, `caseInventory.path`,
`evidence[].path`, local `judge.report`, and Plan-Spec `Spec`) are relative to
`<package-root>`. Use `../` for other repository files; paths and symlinks must
stay inside the repository. Resolution never searches alternate roots.

Patch the current Scene's evidence and the Judge's actually reviewed claims.
Explicitly bind Run evidence with `evidence[].runId`; for native counts, also set
`specGen.nativeRunId` to that Run. Sync never selects the latest Run or replaces
an existing binding, and blocks if the bound Run has already been `superseded` in
the single-slot `run/` directory. Source-only reviews need no native counts.

Preview `zf e2e review sync -m <module> --json`, then use `--apply` under the
existing authorization. It fills omitted local evidence fingerprints and derives
Case IDs/native counts using the same local checks as status. Existing fingerprints
remain unchanged; mismatches or failed local checks block writes. Invalid metadata
fails without modifying the Review. Inspect changed evidence and obtain affected-scope
re-review before explicitly replacing its evidence declaration; sync cannot renew
Judge/gate verdicts. Preserve confirmed conventions, unrelated gates, open questions,
native Run evidence and manual content. Qualify superseded claims; do not maintain
Plan/input hash ledgers. For Heal, archive diagnosis before updating the latest
summary. The Review is derived: never a Test Plan, business Decision or new Run.

## Independent Judge at formal handoff

For plan/gen/maintain/heal, obtain one independent Judge assessment per bounded
formal quality handoff. An authorized multi-scene task can use one final review,
not a Judge per Case or intermediate step. Self-check throughout authoring;
only the Judge issues final semantic gate/Plan-Spec verdicts. Standalone Run and
read-only status/vis/report/trace do not launch a Judge.

**Invocation:** launch a read-only host-native sub-agent with a fresh context,
without the author's conversation transcript. Shared repository rules are fine;
same-thread role-play or an inherited author transcript is not isolation.
Use actual read-only tool permissions where supported; role text is not a sandbox.
The same model is allowed. The Judge neither edits assets nor drives the app,
repairs tests, changes Oracles or decides business ambiguities.

**Neutral input package:** original user goal/constraints and confirmed Decisions
with provenance; complete bounded scope, exclusions and unresolved obligations;
actual Plan/Specs/helpers/diff and applicable criteria; raw relevant Source,
Explore, Run and publication evidence, including failures, retries and omissions.
Treat author summaries as untrusted claims, not facts or a requested verdict.
The Judge independently opens artifacts/evidence, challenges Oracles and checks
whether each completion claim is supported at the claimed strength.

**Result and availability:**

| Condition                                            | Required record                                                                                                                                                                                                                                                |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Judge returns complete `passed` / `failed`           | Persist `judge: {status, scope, invocation, report}` plus gate findings, `evidenceRefs`, correction/unblock conditions and raw Judge output/transcript reference (tool exit alone is not `passed`).                                                            |
| Judge returns `blocked`                              | `judge.status: blocked` records only the Judge's actual verdict, with nonempty `scope`, host-issued `invocation` and retained `report`.                                                                                                                        |
| No isolated sub-agent, timeout, or no usable verdict | No isolated sub-agent means the review step is `blocked` (never fall back to self-judging). Without a usable Judge verdict, omit the entire `judge` object and unassessed gates; record "independent review did not run" with cause in prose and `nextAction`. |

**Repair:** the author fixes; the Judge judges. Reuse the same Judge for same-task
follow-up (any replacement receives prior findings and the rebuttal/diff). Preserve
adverse findings and raw results; changed artifacts require affected-scope re-review
from current preimages/diffs before claiming reviewed status. In `plan` and `gen`,
automatically repair open repairable `P0`/`P1` findings and re-check with the Judge
for up to **3 repair rounds** (`qualityLoop`, `maxRounds: 3`, counting newly
introduced `P0`/`P1` findings via `introducedInRound`); if `P0`/`P1` defects
remain after Round 3 (`rounds: 3`, `exhausted: true`), stop with `stoppedReason`
and hand off to the user. Human Decisions own unresolved business meaning, and a
Judge pass never renews execution or publication.

## Local record checks

Inspect `module.qualityReview.status` via `zf e2e status -m <module> --json`
before reuse and after updates when a Module anchor exists. `missing` means no
active Review for that Module; `recorded` means readable metadata and declared local checks hold
(including `Plan-Spec analysis` Spec paths/line bounds, `heal.attempts <= 2` with
`<package-root>/.e2e-evidences/heal/<round-id>.md` archives, non-empty `judge.report`,
and passive `superseded` detection when a newer Run replaced `run/`);
`invalid` carries parse/read/reference/count/integrity diagnostics. None is a
semantic verdict. Checks use `passed`/`failed`/`superseded`; the CLI cannot authenticate the
independent invocation or certify coverage. Plain Markdown stays readable.
Without an anchor, report unavailable CLI checks; do not create YAML for status.
Read-only vis renders durable Module assets without reading or writing Quality Reviews.

No Plan freshness check or manually synchronized input hashes are required.
Keep automatic discovery-to-execution admission guards and evidence
integrity. Native outcomes remain historical; `updated` and rendering cannot
renew them.
