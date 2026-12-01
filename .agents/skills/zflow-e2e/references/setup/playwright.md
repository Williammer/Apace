# Playwright setup

Select the test package/config from intent and repository evidence, not the first
candidate. Keep its original launcher, environment/profile arguments, Projects,
authentication and tests. Cypress or another suitable runner need not be replaced.
Git root, workspace root and test package can differ; preserve the declared
manager, lockfile and resolved install cwd.

`playwright prepare` reuses declared installed dependencies and ensures repo
`.gitignore` covers `**/.e2e-evidences/`; pass `--init` only when creating a
missing config or declaring/installing missing `@playwright/test` (when a config
and declared SDK exist, bind without `--init`). An undeclared dependency (even
with residual `node_modules`) requires `--init` reusing `inspect`'s detected
`playwright.version`, or querying `<pm> view @playwright/test version` within
`versions.compatiblePlaywrightRange` and passing `--playwright-version <semver>`.
When creating a missing UI config, match the package module convention
(`playwright.config.cjs` in CommonJS packages without TypeScript,
`playwright.config.ts` otherwise) and pass `--test-dir` and `--browsers`;
existing configs are never rewritten. Browser selection installs binaries, not
future Run selection.

Config-only or initialization recovery (preview first, repeat with `--apply`,
run static `check`, then smoke):

```bash
zf e2e setup playwright prepare --package . --config playwright.config.ts --init --test-dir tests/ui --browsers chromium --json
zf e2e setup check --checks playwright --package . --config playwright.config.ts --json
npm run e2e
```

Do not use `npx` as a supposedly install-free runtime probe; it may fetch packages.
Use the selected local CLI/original launcher. Prepare never loads config or
replaces existing Consumer scripts or Specs. When `example.spec.ts` is present,
run `npm run e2e` (or `<pm> run e2e` in the selected package) only when
`<testDir>` contains solely `example.spec.ts`; when other Modules or Specs exist,
run `zf e2e run --path <repo-relative-example.spec.ts>` instead (never append
unseparated `--path` to `npm run e2e`) to confirm `example.spec.ts` passes. If
the smoke run fails, diagnose and repair setup, config, browser or script issues
and re-run until `example.spec.ts` passes (reporting unresolvable environment
blockers explicitly).

For authentication, inspect `auth.multiProject` alongside repository app/origin structure,
apply [Setup auth/seed preparation](../../shared/auth.md#setup-inquiry-and-seed-authoring)
to bind setup `projects`, `dependencies`, `use.storageState`, or `metadata.zflowAuth`
directly in `playwright.config` (or explicit `playwright.e2e.config.ts` when locked),
apply [strategy/fixture integration](../../shared/auth.md#three-strategies) (`playwright-auth`
only when `storage_token` or `header_token` is chosen), run static
`zf e2e setup check --checks auth --package <package> --config <config> --json`, and complete
[state/evidence preparation](../../shared/auth.md#discovery-evidence-and-limits).
For borrowed Chrome, read [CDP](../cdp.md) before installing `playwright-cdp` and
composing the Consumer fixture/seed. Managed fixtures install under
`<package-root>/.zflow-e2e/fixtures/` (`<repo>/.zflow-e2e/fixtures/` when single-package);
generated or composed fixtures, auth seeds and configs must import Node dependencies
by bare package specifier (such as `@playwright/test`), never relative paths into
`node_modules`. Modified/unowned resource conflicts require preserving and moving
the customization into Consumer-owned code, not editing ownership markers or
overwriting historical backups. Native discovery checks loading; smoke verifies
actual fixture consumption.
