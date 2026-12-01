# Scene: trace

Load `shared/tools.md`; for Module resolution or path bases, see `shared/assets.md`.

## Goal

Inspect existing traces for a recorded **Run / Test Attempt** through zflow's thin
pass-through. Trace inspection is neither a new Run nor a validated **Heal Cycle**.

## Command

Use `zf e2e trace --help` (forwarded to the consumer's `playwright trace --help`)
for supported native actions (`actions`, `action`, `errors`, `console`, `requests`,
`snapshot`, `screenshot`, `attachments`, `close`):

```bash
zf e2e trace open <trace.zip> [native trace options]
zf e2e trace open -m <module> [native trace options]
zf e2e trace -- snapshot <action-id> --phase before -- eval '<expression>'
zf e2e trace close
```

- zflow consumes `-m`/`--module` and `--json` before `--` and forwards remaining
  arguments unchanged to `playwright trace` (after `--`, all tokens forward).
- Bare `open` checks the single-slot `<package-root>/.e2e-evidences/run/` execution
  manifest first for the newest `trace` attachment (enforcing Module scope when `-m`
  is given), falling back to the newest `trace.zip` by mtime within the allowed scope;
  missing artifacts return `blocked`. There is no run-ID shorthand handler: pass the
  exact retained `<trace.zip>` path and verify run provenance.
- `trace open` (Playwright 1.63+) loads CLI inspection state under mutable
  `.playwright-cli/trace` (coordinate concurrent use; `close` cleans only that working
  dir). On older runners lacking `playwright trace`, use native `show-trace` explicitly
  without fetching another Playwright version. `--json` wraps invocation outcome only.
- In `heal`, resolve `nativeResultFile` -> `results` -> the exact **Test Attempt**
  (`runId + native testId + project + repeatEachIndex + retry`; `retry=0` is original,
  omitted older metadata stays `unknown`) -> `trace` attachment, and record concrete
  action/request IDs and observations. Honor repo access/retention policies on trace data.
