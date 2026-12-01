# CDP admission: verified, deliberately narrow

## Verified matrix

Verified locally on macOS using **Playwright Test 1.63.0**, an owned synthetic HTTP
application and a disposable Chrome profile:

| Runtime/session                           | Browser                        | Context strategy                                      | Admitted behavior                                                                                          |
| ----------------------------------------- | ------------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `chrome` or `chromium` + `attach-current` | Google Chrome with CDP enabled | Exactly one existing context; dedicated page per test | Absolute-URL navigation, normal locator click, DOM assertions; existing local storage intentionally shared |

Other builds, applications, selectors and protocol features need separate validation;
artifact capture, downloads, browser CDP sessions and emulation are outside this
borrowed-context matrix (use native Playwright browsers for fresh UI E2E runs).

## Borrowed-session Explore (`playwright-cli` & `agent-browser`)

Plan/Explore and native Run are separate entry points. Use the auto-bound browser
CLI's attachment capability or an explicitly supplied endpoint for Explore.
Endpoint discovery is not connection proof; a closed default port alone does
not establish that every endpoint is unavailable. Native Run retains its shared
CDP detector and `--cdp-endpoint` option (`ZFLOW_CDP_ENDPOINT`, `ZFLOW_E2E_SESSION`,
`cdpTestDetails`); never run `zf e2e run` as an Explore diagnostic.

1. **Attach with `playwright-cli` (default when local Playwright `>=1.59` exists):**
   check the selected Consumer's installed Playwright version (`zf e2e setup inspect --package <package> --config <config> --json`),
   then connect via `node <playwright-pkg>/cli.js cli attach --cdp=<http-or-ws-endpoint>`
   (or `attach --extension=chrome` when the Playwright browser extension is active),
   then immediately open a dedicated owned tab with `tab-new <authorized-url>`.
2. **Attach with `agent-browser` (auto-fallback or Chrome 136+ `--auto-connect`):**
   when local Playwright is absent or Chrome 136+ remote debugging is enabled in
   `chrome://inspect/#remote-debugging` without a static CDP URL or extension, attach
   via `agent-browser --auto-connect tab new <authorized-url>` or
   `agent-browser --cdp <port-or-ws-url> tab new <authorized-url>`.
3. **Verify read-only before acting:** capture a fresh `snapshot` (`snapshot -i` in
   `agent-browser`) on the owned tab and verify the authorized origin and identity/role
   read-only; record the endpoint/mode and borrowed-Context evidence. Never launch a
   fresh browser, run a login seed, apply managed auth, reset storage, or read/mutate
   unrelated existing tabs. On failure, repair debugging (`chrome://inspect`) or record
   `blocked` and ask for a session decision without switching sessions silently.
4. **Release only the owned tab:** keep trace/video/screenshots disabled in borrowed
   sessions; when finished, close only the owned tab (`tab-close` / `tab close`) and
   run `playwright-cli detach`, leaving the user's browser process, borrowed Context,
   and existing tabs intact.

## Fixture opt-in protocol (`attach-current`)

Import `test`, `expect` and `cdpTestDetails` (or `createCdpTest(projectTest)` to
preserve independent project fixtures without overriding browser/context/page or
browser options) from `.zflow-e2e/fixtures/cdp` using the consumer's relative path.
Native `.only`, `.skip`, `.fixme` and `.fail` accept `cdpTestDetails` in the same
details position, and existing annotations combine as:

```ts
test("case", { annotation: [cdpTestDetails.annotation, { type: "case", description: "C-1" }] }, async ({ page }) => {
  await page.goto("http://127.0.0.1:3000/checkout", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#confirmation")).toHaveText("Confirmed");
});
```

Every selected fixture-path test (including executed project dependencies) must
expose `{ type: "zflow-cdp", description: "v1" }` during native `--list` discovery
via the supplied fixture rather than describe-level or forged markers.

This is a **cooperative, same-process trust protocol** (not a security sandbox);
rely on native `--list` discovery rather than source substring checks. After a real
connection and runtime identity check, the fixture emits `zflow-cdp-executed`
(`runtime`, `protocolVersion`, `userAgent`, `endpoint`, `strategy: "borrowed-context-owned-page"`),
which the evidence reporter requires for non-skipped results (update older managed
fixtures through `setup` if missing).

## Configuration admission and ownership

- Require `workers: 1` and `retries: 0`, including describe-level retry overrides.
- Use a dedicated borrowed-session Project with no inherited context options, managed
  auth or login dependencies; check top-level `use`, `globalSetup`/hooks and Project
  dependencies because a separate Project name alone does not remove inherited side effects.
- The borrowed-Chrome fixture's effective `use` allows only `browserName: "chromium"`, `trace: "off"`,
  `video: "off"`, `screenshot: "off"`, and finite nonnegative `actionTimeout` /
  `navigationTimeout`, plus a boolean `headless` hint (ignored when attaching).
  These options may also be absent.
- All other explicit `use` options are rejected, including `storageState`,
  viewport/device settings, locale, permissions, launch/connect options,
  user agent, context options, artifact objects, and arbitrary project options.
  Independent custom fixtures with defaults are supported; configurable custom
  `use` option admission has not been implemented.
- No browser launch fallback, no fallback `newContext` for Chrome, no termination
  of borrowed contexts/browser processes, and no reuse of existing pages.
- The exact HTTP(S) or WS(S) endpoint goes to `chromium.connectOverCDP` with a
  10-second connection timeout. An HTTP `/json/version` response is not treated
  as a successful WebSocket connection. Runtime identity is checked before the
  test body, not inferred from the requested CLI flag.
- Owned pages close in `finally`; the connected Browser's
  `close()` disconnects this client, as verified by endpoint reconnection and the
  surviving sentinels. Tests must not close the borrowed browser/context, create
  untracked pages, or start/stop borrowed tracing themselves.
- Borrowed-Chrome CDP execution uses `PLAYWRIGHT_NO_COPY_PROMPT=1` to prevent Playwright's automatic
  failure-context snapshots from inspecting an existing borrowed page. Trace,
  video, and screenshot capture remain disabled; no tracing state is borrowed.
- Borrowed Chrome is session-bound, not clean-state, replayable, or CI-ready.
  Endpoint access must be explicitly authorized. Never point validation at a
  person's ordinary browsing session.

Configuration admission runs during discovery. UI/debug execution is rejected
for `attach-current` because it skips the discovery/evidence chain. Other native
interactive sessions remain supported.
