# Project Context

Load for Plan/Gen binding, including existing Modules. **Project Context** binds
the Consumer Project's repo, workspace, test package/config, manager and environment,
not a Test Module or Playwright Project. Apply sections 1-3 during binding;
sections 4-6 only when preparing live work, auth or required providers.

## 1. Resolve artifacts before inquiry

Run `zf e2e status --json` in the consumer repo with supplied `-m <module>`.
Read `planning`, `.zflow-e2e/environment.json`, `e2e-module.yaml`, the current Plan,
Specs/helpers, Review and retrieval history, including manual edits.
Read any repo-identified status document; do not create another or treat it as business authority.

| Selection      | Rule                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Module         | Explicit selection, then nearest anchor; multiple candidates require a choice                                            |
| Plan           | Resolve `plan.kind` / `plan.path` under `shared/assets.md`; preserve the bound Plan and path                             |
| Multiple Plans | Without an explicit binding, preserve conflicting Plans until supersession is resolved                                   |
| Missing Plan   | Report the missing Plan; planning must establish source-grounded Cases before generation                                 |
| New location   | Confirm, edit, or provide Module root and Plan folder; default new Plans to `<module-root>/plan/` and record the binding |

Carry the bound path through reads, patches and `zf e2e status -m <module> --json`.
`-m` matches the Module root's last path segment; native `testDir` stays unchanged.
Classify initial/incremental/mixed work per Case, not Spec-file presence.

## 2. Use the Plan-backed contract

Authoring is **Plan-backed** only. Missing Plan means unfinished planning.
Route unknown/changed expectations to Plan; Gen uses complete source-grounded
Cases from the current revision. Setup does not create Plans. Do not ask for a mode preference.
Confirm scope/location before creating artifacts.
Disambiguate casual `plan.md` wording before touching any development task plan.

## 3. Ask only consequential missing questions

Reuse unchanged confirmed decisions; ask only for missing, changed or conflicting
information. Tool/auth/readiness checks still require current evidence.

| Group        | Collect                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------ |
| Intent       | Business goal, in/out scope, roles and critical Journeys                                   |
| Requirements | Issue tracker/Linear, requirement document, docs folder or explicit user acceptance criteria |
| Design       | Figma file/node or equivalent source and relevant variants, if any                         |
| Project      | Source entry, config/tests/fixtures, Module root and Plan folder                           |
| Explore      | URL, authorization, role/auth, safe seed/cleanup and allowed effects                       |

Use one grouped fill-in round, not a two-step follow-up. Pre-fill discovered
URLs/ticket keys/app paths with provenance and confirm/override; discovery is not
confirmation. Keep `None` last. Wait for promised materials. Linear/Figma are
optional; implementation/visual text does not establish business persistence.

Before inventory writes, load `shared/review.md`; record agreed inventory in
`e2e-module.yaml` before acquisition. Keep unanswered questions/affected Cases in
sibling `pending-items.md`: Record and confirm later under `shared/decisions.md`.
Keep confirmed choices in the manifest/Quality Review, not another status log.

## 4. Preparation, session and auth

Follow `shared/verification.md` for adapter-first Launch; record preparation
ownership separately from `explore.tool` and Session Policy, and never silently switch sessions:

- **Agent-prepared:** apply `shared/verification.md` and honor Plan's no-adapter choice.
- **User-prepared:** check readiness or wait for the user. No Agent install/build/start/restart permission.
- **Borrowed session:** prefer authorized already-open authenticated Chrome; load
  `shared/auth.md` and `references/cdp.md` for read-only identity checks without login seeds.
- **Separate test-only Chrome:** load `shared/auth.md` and reuse native `playwright.config` auth/seeds
  (missing/changed auth uses scoped Setup preparation).

## 5. Bind the Explore tool before driving

Ask only for live Explore authorization (`skip` source-only vs live Explore) and
**Session Policy** (`Borrowed session` vs `Separate test-only Chrome`) when
unconfirmed or changed—never ask the user to choose a browser driver from a menu.
Honor an explicit user override or existing `explore.tool` in `e2e-module.yaml`;
otherwise auto-bind deterministically and record `explore.tool` as `playwright-cli`,
`agent-browser`, `other` or `skip`:

1. **`playwright-cli` (default):** consumer-local `node <playwright-pkg>/cli.js cli`
   (`npx --no-install playwright cli`) when local Playwright (`>=1.59`) is installed.
2. **`agent-browser` (auto-fallback):** `agent-browser` on `PATH` when local Playwright
   is absent, for non-Playwright targets, or for Chrome 136+ `--auto-connect` without a
   CDP endpoint URL or Playwright extension.
3. **`other`:** reuse an already-exposed session browser tool only when neither CLI is available.
4. Otherwise offer `/zflow-e2e:setup` / CLI installation or explicit `skip`.
   Unconfirmed live Explore or Session Policy remains `blocked`.

Before live preflight, load `shared/mcp-tools.md` and `shared/verification.md`;
execute Launch -> Doctor for the selected app URL and Plan's readiness predicate.
Prepare stopped apps as above; recheck. `skip` requires a user decision.

## 6. Provision only needed providers

Linear needs `linear` and Figma needs `figma`; local docs/user criteria and CLI
browser exploration (`playwright-cli` / `agent-browser`) need no MCP provider.
Before provisioning, load `shared/mcp-tools.md`
for preview/consent, host loading and conflict handling. Installation is not source access.

Missing required provider: preview `zf e2e install --host <actual-host>
--scope project --providers <needed>` before consented apply, not an unbound call
or all-provider install. Configured/loaded/authenticated/tool-ready remain
separate facts, not acquisition proof.
