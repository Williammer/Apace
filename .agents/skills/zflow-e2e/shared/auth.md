# Native Playwright authentication and login seeds

There are three strategies: `storage_state`, `storage_token`, and
`header_token`. Inspect `zf e2e setup inspect --json` (`auth.multiProject`,
`auth.multiProjectEvidence`, `auth.configuredStrategies`, `auth.hasManagedFixture`)
alongside repository workspaces, service/port declarations, README, compose, and
Playwright `projects[]`. `auth.multiProject: true` is an informational multi-app
signal and does not imply every package has a separate identity: bind setup
`projects`, `dependencies`, `use.storageState`, or `metadata.zflowAuth` directly
onto each target Project/role in `playwright.config` (or an explicit
`playwright.e2e.config.ts` only when the host config is locked), while leaving
public Projects unbound. `e2e-module.yaml` carries no auth fields or references.

## Setup inquiry and seed authoring

Setup prepares native `playwright.config` auth topology, its required login seed,
and any needed `.zflow-e2e/fixtures/auth.ts` binding together. This
requires no Test Module or Plan. The Host Agent uses its actual Inquire tool;
the CLI does not prompt or generate login code. Reuse confirmed unchanged choices.

1. Inspect the selected native config, dependencies, login seeds/POM/API helpers,
   current project auth and relevant app source. Read `auth.multiProject` plus
   workspace packages, multi-app README/compose/`.env` services/ports, and
   Playwright `projects[]` to determine which Projects share one session versus
   require separate role/site bindings in `playwright.config` (or an opt-in
   `playwright.e2e.config.ts` when the root config cannot be modified); confirm
   with the user via Inquire when scope or role mapping is ambiguous. Establish
   the real login or token contract and an observable identity/role check. Source
   proves feasibility, not the intended business permissions.
2. Recommend existing native authentication or one of the three strategies
   from those findings. Use the human labels saved login state, localStorage token
   and request Header token. Have the user confirm the final strategy and
   implementation when not already confirmed in this session. Auth is shared across
   the application's browser/device Projects via native `dependencies`,
   `use.storageState`, or `metadata.zflowAuth`; do not ask for an auth Project.
   `header_token` currently requires Chromium; the other strategies retain native
   browser/device selection.
3. Inquire only for essential inputs that source cannot establish: intended
   app/environment/platform, account/role, credential environment-variable names,
   expected identity/permissions and allowed login effects. Ask for references,
   never plaintext passwords/tokens or their values. For MFA/manual login,
   establish the human step and handoff. For `storage_state`, reuse an existing
   working seed/dependency/state first; otherwise propose a source-grounded seed
   location. Missing essential information blocks that login step while independent
   inspection continues.
4. Bind the confirmed Project topology in `playwright.config` (or explicit
   `playwright.e2e.config.ts`). Consumer-installed helpers remain normal native
   imports; seeds and fixtures import Node dependencies by bare package specifier
   (such as `@playwright/test`), never relative paths into `node_modules`. For a
   supplied remote template, retrieve its required seed/helpers during Setup,
   inspect executable code, preserve imports, and record URL/revision/local paths
   in the handoff. Run never downloads auth files or synthesizes wrapper configs.
5. When generating a seed, read the actual login helper, fixture and source first.
   Reuse that implementation or implement only the confirmed UI/API contract.
   Use runtime environment references, verify the selected identity/role, and await
   state creation at the configured native `use.storageState` path. Keep seeds
   outside business discovery (`testMatch` / dedicated setup `testDir`). Invented
   endpoints/selectors, forged tokens and weakened identity checks cannot
   establish working login.
6. Setup authors login seeds; Gen authors business Specs. Supplied token strategies
   need no seed. Check imports and native discovery with the selected Consumer
   launcher. `zf e2e run --list --json` works without a Module; with one, add
   `-m <module>`. Discovery runs no login and reads no managed token values.
   Execute login only within authorized environment/effects. Hand off file paths,
   strategy, env names, source/helper references and separate discovery, actual
   login and identity-verification evidence/gaps.

## Plan, Gen and Run reuse

Plan, Gen and Run reuse this confirmed setup. Missing or changed auth applies the
scoped Setup procedure above before dependent authenticated work. Module and
native `--path` selection execute the native `playwright.config` Project bindings
directly (`dependencies`, `use.storageState`, or `metadata.zflowAuth`);
`e2e-module.yaml` never embeds or overrides authentication.

For Plan Explore, prefer an authorized already-open authenticated browser when
supported. Verify app/environment/identity/role read-only and record borrowed
ownership. Preserve existing native Playwright auth and seeds. Use attachment without
managed injection, login seeds or exporting cookies/storage. An expired or
wrong-role session blocks authenticated Explore until restored or a different
session is confirmed. Borrowed observations do not supply reusable auth for native
Gen/Run. The preparation below applies to a separate test-only browser/native
execution, not as prerequisites for attachment.

## Three strategies

Choose the simplest of the three strategies supported by the target app:

1. **`storage_state` (pure native Playwright)**: Configure an isolated setup Project
   (`*.setup.*`) and bind dependent application Projects via `dependencies` and
   `use.storageState`. Needs neither `metadata.zflowAuth` nor `playwright-auth`:

```ts
// login.setup.ts
import { test, expect } from "@playwright/test";
import { loginEditor } from "./auth/login-helper";

test("login editor", async ({ page }) => {
  await loginEditor(page);
  await expect(page.getByTestId("current-role")).toHaveText("editor");
  await page.context().storageState({ path: "playwright/.auth/editor.json" });
});
```

2. **`storage_token` (lazy `localStorage` fixture)**: Declare `metadata.zflowAuth`
   with `auth_strategy: "storage_token"` and flat `auth_state` env mappings on the
   target Project, and compose `.zflow-e2e/fixtures/auth.ts`:

```ts
// playwright.config.ts project entry
{
  name: "app",
  use: { baseURL: "https://app.example.test" },
  metadata: {
    zflowAuth: {
      auth_strategy: "storage_token",
      auth_state: { access_token: { env: "E2E_ACCESS_TOKEN" } },
    },
  },
}
```

3. **`header_token` (Chromium origin-scoped header fixture)**: Declare
   `metadata.zflowAuth` with `auth_strategy: "header_token"` and flat `auth_state`
   header-to-env mappings (`prefix: "Bearer "` optional) on the target Chromium
   Project, and compose `.zflow-e2e/fixtures/auth.ts`:

```ts
// playwright.config.ts project entry
{
  name: "api-console",
  use: { baseURL: "https://app.example.test" },
  metadata: {
    zflowAuth: {
      auth_strategy: "header_token",
      auth_state: { Authorization: { env: "E2E_ACCESS_TOKEN", prefix: "Bearer " } },
    },
  },
}
```

For `storage_token` or `header_token`, install only `playwright-auth` with
`zf e2e setup resources install playwright-auth --package <package> --config <config>`
(preview first, then `--apply` under existing authorization; see `--help`), which
publishes `<package-root>/.zflow-e2e/fixtures/auth.ts`. Compose the installed
helper with existing POM/data fixtures and mark declarations with `authTestDetails`:

```ts
import { test as projectTest } from "../fixtures";
import { createAuthTest, authTestDetails } from "../../.zflow-e2e/fixtures/auth";
const test = createAuthTest(projectTest);

test("authenticated journey", authTestDetails, async ({ page }) => {
  await page.goto("/console");
  // Assert actual identity/role and business outcomes.
});
```

Token scope uses explicit `origin` in `metadata.zflowAuth` when set, otherwise
the selected Project's effective `use.baseURL` (credential-free HTTP(S)). Module
sources and `app.url` do not select token scope. Environment variables in
`auth_state` resolve lazily inside worker/test execution—never at config load or
`--list`. `storage_token` seeds `localStorage` before navigation without minting
or refreshing tokens. `header_token` blocks service workers (`serviceWorkers: "block"`),
uses Chromium CDP `Fetch` on exact origin hops, and disables automatic API redirect
following (`maxRedirects: 0`); Firefox/WebKit and UI/debug require `storage_state`
instead. Single-owner conflicts with native `use.storageState`, `use.extraHTTPHeaders`,
`use.httpCredentials`, or `use.connectOptions` fail closed, and managed Run
authentication rejects borrowed `attach-current` sessions.

## Discovery, evidence and limits

After binding auth in `playwright.config` or installing `playwright-auth`, run static `zf e2e setup check --checks auth --package <package> --config <config> --json` before execution to catch malformed `metadata.zflowAuth`, unsupported legacy auth files or missing managed fixtures.

Native `playwright test`, IDE Test Explorer, `playwright-cli`, and `zf e2e run`
consume the same `playwright.config` and saved auth state without wrapper configs. `zf e2e run -m catalog`
executes native login dependencies before business tests; failed setup blocks
dependent execution. `--list --json` discovers without login or managed token
values. Discovery checks `authTestDetails` (`zflow-auth:v1`) on `storage_token`
and `header_token` tests; execution checks `zflow-auth-executed:v1` runtime
evidence, including expected failures. If `use.storageState` is missing before
separate-browser CLI exploration (`playwright-cli state-load` or `agent-browser --state`),
run the native setup Project through the selected Consumer launcher first (`shared/mcp-tools.md`).

`--no-deps` skips native Project dependencies and teardown (including data setup)
while still running ordinary fixtures, `beforeAll`/`beforeEach`, auth injection,
`globalSetup` and explicitly selected native Projects; `zf e2e run` blocks
`--no-deps` when a selected Project's `use.storageState` file is missing. Apply the
`--no-deps` decision rules in `references/run.md`: fixture execution or state-file
presence proves plumbing only, so Specs and seeds must verify the selected
identity/role through business assertions.

Isolate state paths across concurrent mutable sessions, follow Consumer
ignore/retention policies (only Fill step titles omit input values), and manage
token refresh externally.
