# Fictional ticket snapshot: APP-101 item creation

**SIMULATED SOURCE CONTENT. No provider was contacted.**

- Source: https://issues.example.invalid/browse/APP-101
- Scope: Parent APP-101 and relevant child APP-102
- Illustrative tools: Linear MCP issue read -> scoped sub-issue list -> child issue read
- Simulated retrieval time / revision: 2000-01-01T00:00:00Z / example-r1
- Completeness in this example: Parent and one child; no omitted relevant pages
- Content form: Fictional paraphrase, not a raw API response

## Parent AC1

An editor can open Create item from the Item library. The dialog contains a Title
field and Create/Cancel actions.
Cancel returns to the library without creating or changing an item.

## Parent AC2

After creating an item with a valid title, the item appears in the library and
remains after reloading.

## APP-102 AC1: empty-title validation

When an editor submits an empty Title, creation is rejected, the dialog remains
open, and a required-title error is displayed at the field.
No item is created; returning to and reloading the library preserves its prior records.
