# Scene: status

Load `shared/tools.md`; for Module resolution, see `shared/assets.md`.

## Goal

Read Project Context preparation, Test Module mode, the current **Test Plan**,
**Quality Review** local verification and the latest **Run** as separate facts.
Query success is not readiness or acceptance. Do not change files.

```bash
zf e2e status
zf e2e status -m <module> --json
```

Without `-m`, report every Test Module in the repository in `modules`, plus
top-level `lastRun` and `failedAttempts` from the selected Playwright package's
single-slot `<package-root>/.e2e-evidences/run/`, including when invoked from a
Module or workspace subdirectory. Each Module entry includes its manifest path,
Plan, Quality Review (matched when the package's active Review targets that Module)
and latest Run (matched when `lastRun.moduleName` matches that Module); no Modules
produces an empty array while still surfacing unscoped/`--path` `lastRun`. With
`-m`, report only the selected `module` using the existing resolution rules; if
`-m` is missing or ambiguous (for example before `plan` creates `e2e-module.yaml`),
`status` exits `blocked` while still returning repository-level `environment`,
`playwright`, `mcp`, `skills` and `lastRun` facts without selecting another Module.
Repository-wide listing does not change the saved Playwright project binding;
`playwright` still describes the current project selection or its problem.

Explain, do not invent:

- Playwright missing vs skill files missing vs host session not loaded
- Fixed `planning.mode: plan-backed`; `effectiveModuleMode` is null for the
  repository-wide listing and describes the selected Module with `-m`
- A missing Plan versus an authored Plan; mode alone establishes neither a
  readable contract nor complete Cases
- Current Plan intent versus derived quality findings and the last native Run
- Session-bound / experimental limitations on the last run

For Plan-backed handoffs, specify `-m <module>`; status resolves its unique Plan
path and returns single-Module `manifestSecrets`, `sourceRecords`,
`planDiagnostics` (Case grammar, duplicate IDs, missing checkpoints) and terminal
`failedAttempts` (`errorFirstLine`, `tracePath`). Multiple different Plans are
reported as a layout conflict; no files are changed.

Skill "loaded in the current host session" is unknown to the CLI. Say so.

`mcp.mcpConfigPresent` reports preset file existence while `mcp.configStatus`
(`absent`, `valid` or `malformed`) and `mcp.problems` report static syntax validity
without executing servers. Loading, authentication, resource access and
tool readiness remain separate `unknown` facts; do not perform implicit login or
tool calls during this read-only command. `zf e2e install --host
<actual-host> --scope project --providers <needed>` previews the selected entries
and validates strict JSON without applying changes.

`module.qualityReview` reads `<package-root>/.e2e-evidences/e2e-quality-review.md`
when its `module` matches the inspected Module (`missing`, `recorded` or `invalid`;
see [Local record checks](../shared/review.md#local-record-checks)):

- `recorded` means local file/checkpoint/Run references, optional `sha256` hashes,
  `caseInventory` grammar and native Run counts (`verification.checks`) hold (or
  a bound Run is passively marked `superseded` after a newer Run replaced `run/`)—not
  that semantic gates or product behavior passed, and top-level query success does
  not hide `playwright.problem` or Module/package mismatches.
- Missing `judge` means no structured independent verdict is recorded; CLI checks
  cannot authenticate host isolation.
- `lastRun.status` (`passed`/`failed`/`timedout`/`interrupted`/`running`/`blocked`)
  must be read alongside `phase` (`discovery` passed is not execution passed);
  Run outcomes are historical, and `vis` script hashes are checked as part of the
  main Skill pack.

Managed pack ownership and content hashes are separate from session loading:
`status` inspects the auto-detected or persisted host, and a marker/path
validation problem means management is blocked, not that the skill is healthy.
When choosing a `zf e2e skills` action (`install` or `update`), follow the destination and ownership boundaries in `shared/tools.md`.

Next action should be one concrete scene or CLI command, or a blocked restore step.
