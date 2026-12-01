# Source acquisition record: <Module / scope>

- Batch: <unique local batch ID>
- Purpose / requested scope: <feature, roles, sources, source sections>
- Started / finished: <actual ISO timestamps or not started>
- Path bases: <repo inputs are repo-relative; snapshot paths are Module-relative>
- Storage / redaction policy: <permitted minimum content and restrictions>

## Source inventory and attempts

One canonical record per declared source/scope, including unread/failed sources.
Reuse an existing equivalent record instead of opening another ledger. The
returned content may live below in this same file, or at a readable authorized
snapshot/controlled reference. Plan and Review cite it; do not recopy these facts.

| Source ID / exact kind + URL/path | Attempt (`1/3..3/3`) & required / acquired scope        | Actual channel/tool + sanitized arguments                  | Read time / real version or unknown | Result                                | Returned content + host-generated call/result reference                                                                  | Omissions / error / user fallback (`stop_without_mcp` \| `continue_without_mcp`) |
| --------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| <S-ID / identity>                 | <attempt N/3; sections/nodes incl. pagination/children> | <actual call or user paste/export; not called when unread> | <actual values; empty if unread>    | <passed / blocked for required scope> | <same-file section, snapshot or authorized controlled reference; actual invocation provenance or explicitly unavailable> | <specific gap, immediate auth stop, or 3/3 fallback decision>                    |

## Retained source content or references

<!-- Keep authorized excerpts separate from paraphrase; cite Plan Requirements/Decisions rather than adding a second extraction table, and keep App observations in their own journal/index. -->
