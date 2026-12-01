# Scene: add

Add source-grounded tests through **Setup → Plan → Gen** in one request.
An explicit Add request includes the request to continue from Plan into Gen;
carry the same target, Requirements and authorization through the three stages.
Load each Scene only when entering its stage; its existing contract governs.

## Establish the request

Bind the Consumer Project, intended test layer/entrypoint, Module or output scope,
Requirements and supplied Sources. Reuse confirmed choices and existing assets;
ask together only for unresolved choices that change scope, Oracles or effects.
Continue independent work while a dependent Case or verification is blocked.

## Continue through the stages

1. **Setup:** load `references/setup.md`. Inspect current facts, reuse the
   Consumer launcher and prepare only missing capabilities under the existing
   authorization. Carry its project/context and actual readiness gaps forward;
   static checks or installed files do not prove runtime readiness.
2. **Plan:** load `references/plan.md`. Read the current Plan/Specs and source
   evidence, then reconcile this request into complete source-grounded
   Cases/Oracles. Reuse stable IDs, snapshots and confirmed Decisions. Resolve
   repairable `P0`/`P1` Plan findings within Plan's 3-round `qualityLoop` before
   entering Gen; if Round 3 still leaves open `P0`/`P1` Plan defects, stop and
   report to the user instead of generating Specs from a defective Plan. Missing or
   conflicting expectations block their dependent Cases; retain the gaps.
3. **Gen:** load `references/gen.md`. Use eligible complete Cases from the
   current Plan, compare actual Specs and apply only needed changes. Preserve
   no-ops and manual edits. Follow Gen's semantic checks and authorized native
   discovery/trials; keep unavailable execution explicitly unverified.

Generation currently produces Playwright Specs. If the chosen
Consumer runner is outside Gen's support, retain applicable Setup/Plan work and
hand off that generation gap; changing its test stack is a separate choice.
Each stage may reuse already-satisfied work; repeating Add is not a reason to
duplicate Plans, Cases, Specs or installations.

## One bounded handoff

Load `shared/review.md` and `references/quality-gates.md` before formal handoff:
self-check each stage, then obtain one independent Judge assessment for the
combined scope (missing isolation leaves the handoff explicitly unreviewed).

Report Setup reuse/changes and readiness gaps; Plan path and selected/blocked Cases;
Spec changes/no-op, actual native evidence, Judge result and next action.
