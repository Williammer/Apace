# Scene: run

Load `shared/tools.md` and `shared/verification.md`.
For Module resolution or selector/`--config` path bases, load `shared/assets.md`;
for native `playwright.config` auth, `metadata.zflowAuth`, or login seeds, `shared/auth.md`.

## Goal

Execute existing native **Specs** in the selected **Consumer Project** through
zflow's thin wrapper. A standalone Run does not require a Test Plan or
Test Module; do not import Gen's G1 contract gate into this command.
Execution still requires authorization for the target, identity, scope and
effects. Resolve the actual selection and proof/teardown recipe before running.
The wrapper retains emitted artifacts; tests and the Host Agent remain
responsible for action/state/side-effect checks and owned-resource cleanup.

## Command

Use `zf e2e run --help` for supported `--browser` engine/channel mappings and flags,
and the consumer's `playwright test --help` for native options:

```bash
zf e2e run -m <module> -- --project=chromium --grep smoke
zf e2e run --path e2e/example.spec.ts
zf e2e run --session=attach-current --cdp-endpoint <url> -- --workers=1
```

- Requires Playwright Test 1.56+ (`--add-reporter` on 1.63+, wrapper config on 1.56–1.62).
  Without extension options, keep the consumer's effective projects and state.
- Module auto-selection remains the default. `--path` / `-p` forwards its required,
  non-empty value as a native Playwright file selector and skips Module lookup
  while still enforcing native `playwright.config` auth gates; it conflicts with `--module` / `-m`.
  Path runs retain project configuration, browser selection and unscoped
  Run evidence. Empty matches block execution without widening the selection.
- `--browser` intersects Module scope and native `--project`/selectors/grep by
  effective engine/channel (`use.browserName` -> `use.defaultBrowserType` -> Chromium;
  branded `chrome`/`msedge` require explicit `channel`); empty intersections return
  blocked/2. Setup defaults to Chromium; run never installs browsers or synthesizes projects.
- `--session=fresh` rejects configured storage state or remote connections (including
  setup dependencies). `attach-current` reuses an authorized Chrome/Chromium Context
  (detecting an active port or `DevToolsActivePort`, or using `--cdp-endpoint`; read
  `references/cdp.md` first).
- zflow registers only its own `--browser`, `--session`, `--cdp-endpoint`,
  `--module`/`-m`, `--path`/`-p` and `--json` options; other Playwright options and
  selectors are passed through unchanged before or after `--`, validated against the
  consumer's own option signatures. Interactive `--ui`/`--debug` sessions skip
  test-list and the evidence reporter, record session exit only, and reject `--json`
  and `attach-current`.
- Real executions replace the single-slot `<package-root>/.e2e-evidences/run/`
  directory (sibling to Playwright's `test-results/` and `playwright-report/`) with
  `record.json`, `execution.json`, `execution.log` and `html-report/`; read-only
  `--list` stays in `os.tmpdir()` without clobbering `run/`. HTML auto-open is
  disabled (use `report`). zflow does not serialize runs; coordinate overlapping
  native output folders.
- Non-interactive `execution.json` retains one result per **Test Attempt**
  (`runId + native testId + project + repeatEachIndex + retry`; `retry=0` is original,
  missing older repetition metadata stays `unknown`), copying attachments at `onTestEnd`
  before retries overwrite them. Join `results.id` to `tests.id`. A passing retry
  remains flaky; `on-first-retry` misses the original failure (use authorized
  `retain-on-failure` or bounded `--trace=on` for RCA, never overriding CDP limits).
- **Evidence Publication** is opt-in via `.zflow-e2e/observability.json` or endpoint/S3
  env overrides after teardown for eligible noninteractive attempts (GitHub Actions
  destinations stage `bundle-path` for upload with `if: always()`). Native attachments
  are unredacted. The observability guide is not bundled in this Skill; explicitly
  report when a requested external guide is missing, and rely only on actual CLI
  `--help`/schema or an authorized matching guide. Missing publication docs never block Run.

## Auth preparation and --no-deps decision

Before Run, reuse Setup's confirmed native `playwright.config` auth and seed
for the intended app/environment/role.
If the choice or essential user inputs are missing/changed, inspect the repo and
follow the Inquire procedure in `shared/auth.md` as scoped Setup preparation in
place before authenticated execution.
The user confirms the final strategy; do not silently choose or rewrite it.

`--no-deps` is optional and skips all native Project dependencies and their teardown
relationships (not package installation). Auth injection, ordinary fixtures,
`beforeAll`/`beforeEach`, `globalSetup` and explicitly selected setup Projects still
execute; `zf e2e run` blocks `--no-deps` when a selected Project's `use.storageState`
file does not exist yet.

Decide from actual run context:

1. Read the selected native config/dependency graph, project auth and prior run
   evidence. Default to normal preparation on a first run, environment/account/role
   changes, missing state, rejected/expired login, or uncertain data prerequisites.
2. For a focused rerun after a successful setup, consider `--no-deps` only when the
   same app/environment/identity/role and all dependency-created data remain usable.
   Use prior successful login plus current identity/role/readiness evidence; a
   state file's existence or JWT exp alone is insufficient. Reuse confirmed
   evidence where valid, or perform an authorized identity check. If evidence is
   insufficient, keep normal preparation. Do not skip unrelated data dependencies
   just to save login time. Token strategies still need their environment values.
3. Preserve an explicit user flag choice. If its prerequisites are missing,
   explain/block the affected execution; do not silently rerun setup or broaden
   side effects after auth failure. Missing/changed required inputs use scoped
   Inquire. Apply existing authorization to preparation and teardown.
4. Record the selected mode (normal preparation or --no-deps), reason, prior Run ID
   and current precondition evidence, exact command and actual result in
   `.e2e-evidences/run/verification.md` or the existing quality review.
   Keep auth/login failures visible without automatic mode-switching retries.

```bash
zf e2e run -m <module>                                            # normal preparation
zf e2e run -m <module> --project=chromium --grep smoke --no-deps  # verified reuse
```

## Handoff

Point at native results and action/state/side-effect proof; descriptive Plan Cases
are not executed proof, and session-bound runs are not CI-ready. Report owned-instance
cleanup, residual resources and evidence readability after teardown per
`shared/verification.md`. Failures stay failed without auto-starting Heal; route
next to `status`, `report` or `heal` as requested.
