# Scene: setup

Choose the **Consumer Project**'s entrypoint and **Project Context**.
An existing runner needing no new resources is complete integration.

## Choose from current facts

1. Run `zf e2e setup inspect --json` from the intended directory; use `--path`
   to narrow inspection. Read relevant repository instructions, CI,
   manifests, launcher and test support code. Check the installed Skill's
   `manifest.json` CLI range against the actual CLI version. Missing/mismatched
   tooling needs the approved distribution, not a new Node project in the Consumer.
2. State the integration choice briefly: **test layer and target; test assets,
   launcher/cwd and dependencies; app/service or artifact and environment;
   required resources/tools; verification entrypoint**. Tests, app and dependencies
   may live in different repositories or modules. Reuse confirmed choices; ask
   together only for unresolved decisions that change this choice.
3. Read only the matching recipe before integration:

   | Target                                                             | Recipe                              |
   | ------------------------------------------------------------------ | ----------------------------------- |
   | Existing suitable Consumer launcher                                | Consumer launcher; reuse test stack |
   | Selected Playwright path, including workspace/config-only recovery | [Playwright](setup/playwright.md)   |

For authentication, load [Setup auth preparation](../shared/auth.md#setup-inquiry-and-seed-authoring)
before binding Project topology in native `playwright.config` and preparing
login seeds or `playwright-auth`, even without a Module/Plan.

## Apply only needed operations

Use `zf e2e setup <operation> --help` for exact parameters. Paths are relative
to Consumer Git root; `--package`/`--config` select the Playwright project.

| Operation                    | Purpose                                                             |
| ---------------------------- | ------------------------------------------------------------------- |
| `inspect`                    | Scoped static facts, candidates, versions and conflicts             |
| `playwright prepare`         | Selected dependencies/config, explicit browsers and default binding |
| `resources install <ids...>` | Only `playwright-auth` / `playwright-cdp` when needed               |
| `check --checks <names...>`  | Selected `playwright`, `resources`, `auth`, `specs`, `mcp` checks   |

Write operations preview by default; repeat the same choices with `--apply`
under the existing authorization. `pending_review` requests apply, not another
permission already granted. Inspect/check never execute Consumer code.
Consumer-owned configuration, fixture composition and launchers receive minimal
reviewable edits; managed resources use the CLI.

On failure, resolve the reported condition in this session, then recheck and
repeat the affected operation. Build-script
approval is a separate trust decision; never auto-approve or switch managers
to bypass it. Preserve partial progress and local customizations.

For missing source MCP registration (`figma` / `linear`), use `zf e2e install` as
described in [mcp-tools](../shared/mcp-tools.md); reuse suitable session tools.
Directory names cannot identify the host.

## Verify and hand off

Check requested static conditions. When `example.spec.ts` is present, run the
selected recipe's smoke entrypoint to confirm `example.spec.ts` passes; if the
run fails, diagnose, fix and re-run until it passes. For app-targeted tests,
confirm the needed service or artifact first; setup authorization alone does not
authorize builds, deployment, login or data mutations.

Report **target/entrypoint; reused or changed files (including auth/seeds); static, discovery,
environment and smoke evidence/gaps**. Separate MCP configured from
loaded/authenticated/tool-ready; unavailable runtime prerequisites block only
that verification.
