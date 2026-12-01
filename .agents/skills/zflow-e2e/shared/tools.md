# Tools

| Scene                   | Required capability                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| add                     | Chain Setup, Plan and Gen in one request with one combined Judge review                                        |
| plan                    | Clarify, acquire scoped Sources, update the current Plan and evidence, render                                  |
| maintain                | Inspect source/Plans/Specs, align assets, verify declared scope                                                |
| vis                     | Render recorded analysis/evidence; report limitations                                                          |
| gen                     | Reuse confirmed conventions or ask when unresolved; reconcile/patch Specs and validate affected tests/Projects |
| heal                    | Inspect failed Run/attempt evidence, test causal hypotheses, patch and validate                                |
| setup                   | Choose the Consumer entrypoint; use only needed explicit `zf e2e setup` operations                             |
| run/status/report/trace | The matching `zf e2e ...` command                                                                              |

Missing capability/permission blocks its dependent step; offer re-auth,
controlled export or human paste.

An independent Judge is required at formal plan/gen/maintain/heal handoffs per
`shared/review.md` (missing isolation blocks review; ordinary read-only delegation is separate).

Use host-configured doc/browser tools (zflow ships no MCP server or `zf e2e mcp`
command). Load `shared/mcp-tools.md` before Linear/Figma MCP or browser CLI calls,
configuration or OAuth.

## Capability boundaries

Use CLI `--help`/schema for supported actions.
`zf e2e run` requires Playwright Test 1.56+ (`--add-reporter` on 1.63+, wrapper
config on 1.56–1.62, never a replacement runner).

`zf e2e skills` (not `setup`) manages explicit `--skill-dirs` or saved `skillDirs`:
`install`/`update` preserve unowned files, back up locally modified managed files,
and keep locally edited retired files. Hashes detect disk drift, not session loading;
marker/path errors block management.

Available: scoped Source records, Explore images, Review diagnostics and `.zflow-e2e/vis.html`
(none proves semantic coverage). Deferred: remote releases, visual diff, full
remote/Run provenance and strong step-assertion registries.
