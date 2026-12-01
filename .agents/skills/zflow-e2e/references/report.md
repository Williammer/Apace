# Scene: report

Load `shared/tools.md`; for Module resolution, see `shared/assets.md`.

## Goal

Open retained native Playwright HTML for a recorded **Run**. It is not a
**Test Plan** review, **Quality Review** or new execution.

```bash
zf e2e report
zf e2e report -m <module>
```

If no report exists, say so. Do not generate an empty success report.

Opening an existing report requires the selected consumer's installed Playwright
CLI, not Setup's package-manager/lockfile checks or Run's minimum runner version.
Project-selection ambiguity and Module/package mismatches still block; never
fetch or substitute another CLI. Report actual viewer failures explicitly.

Read `<package-root>/.e2e-evidences/run/record.json` for its retained `html-report/`
snapshot (`zf e2e run --list` never overwrites `run/`). With `-m <module>` (or
when invoked inside a Module), `report` verifies `record.moduleName` matches that
Module and blocks if the active single-slot `run/` belongs to a different Module or
unscoped run; never fall back to an unrelated `playwright-report` or substitute
`/zflow-e2e vis` Journey HTML for a native Run report.
