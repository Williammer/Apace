# Assets

## Domain language

Preserve terminology, CLI fields and parser headings:

- **Consumer Project** receives integration; **Project Context** selects its scopes.
  **Test Module** scopes business assets; **Playwright Project** selects run conditions.
- **Source Snapshot** is retrieval evidence; **Requirement** / human **Decision**
  ground the current **Test Plan**.
- **Case** is intent, **Oracle** its predicate, **Spec** native code;
  **Native Test** the executor's unit. IDs are not semantic proof.
- **Quality Gate** is a criterion, **Quality Review** an assessment, **Run** execution.
  **Test Attempt** preserves each Project/repetition/retry separately.
- **Heal Cycle** is patch plus validation; **Evidence Publication** optional delivery.
  **Maintenance Pass**, edits and **Requirement Verification** remain independent.

## Module assets

`e2e-module.yaml` anchors a **Test Module**: explicit `--module`, nearest ancestor,
then repo scan; ambiguity requires a choice. `-m` selects a Module, not a Spec.
Standalone Run needs no anchor; vis/maintain discover unanchored Plans with
limited diagnostics.

| File                                    | Role                                                                                    |
| --------------------------------------- | --------------------------------------------------------------------------------------- |
| `e2e-module.yaml`                       | Test Module anchor; name, mode, Plan binding, unified sources and app/data.             |
| Native `playwright.config` auth & seeds | `playwright.config`, `*.setup.*`, optional `.zflow-e2e/fixtures/auth.ts`                |
| `test-plan.md`                          | Current business testing intent, source-grounded Cases/Oracles and explicit gaps.       |
| `pending-items.md` / `e2e-assets/`      | Optional siblings beside `test-plan.md` for blockers and durable screenshots.           |
| Playwright specs                        | Native executable assets implementing reviewed Cases.                                   |
| `.zflow-e2e/`                           | Project binding and derived `vis.html`. Not runtime evidence.                           |
| `<package-root>/.e2e-evidences/`        | Gitignored single-slot Run, Quality Review, Heal, Explore and retrieval logs.           |

Rules:

- `mode` is always `plan-backed`, including when omitted; missing Plans block
  dependent generation. Bind `plan.kind` and manifest-relative `plan.path`;
  explicit bindings win. Native readers support `test-plan`; missing targets or
  other kinds stay unread. Undeclared Plans use unique root/`plan/` discovery;
  distinct files conflict.
- Locate Specs from source path, Module and native config using the path bases
  below. Omitted `specs.dir` scopes the Module root (parent of `plan/` for a
  manifest there). Write external/narrower `specs.dir` relative to
  `e2e-module.yaml`; preserve explicit declarations and inquire on ambiguous
  ownership. Never broaden to the repository to pass discovery. Keep Specs in
  native discovery and temporary copies outside it; staged `*.spec.ts` inside
  `testDir` can execute with their canonical copy.
- Source/data declarations do not trigger fetching, login, seed or cleanup;
  record readiness and effects in runtime evidence. Before Source
  inventory/acquisition, load `shared/source-evidence.md`.
- Native `playwright.config` auth uses [Three strategies](auth.md#three-strategies) and
  [state/admission checks](auth.md#discovery-evidence-and-limits).
  Auth inquiry/seed authoring uses [Setup preparation](auth.md#setup-inquiry-and-seed-authoring);
  business Modules carry no auth fields or overrides.
- Follow consumer access/retention/ignore policies for evidence and auth state;
  retain minimal authorized, redacted source evidence.

## Path bases

| Input                                     | Base                                                                 |
| ----------------------------------------- | -------------------------------------------------------------------- |
| Skill references                          | Installed Skill directory                                            |
| Native Run selectors / `--config`         | Repository root, even when invoked from a subdirectory               |
| `specs.dir`                               | Manifest directory                                                   |
| `use.storageState` / `projects[].testDir` | Selected `playwright.config` directory (Playwright native base)      |
| `plan.path`                                      | Manifest directory                                                   |
| Local `sources[].path`                           | Repository root; remote inputs use URLs                              |
| Quality Review file references            | Selected package root; `../` allowed within the repository                       |
| Plan image links (`./e2e-assets/...`)     | Bound Test Plan directory (`e2e-assets/` sibling)                                   |
| Explore screenshot paths                  | Owning Explore index directory under `<package-root>/.e2e-evidences/explore/`       |

A missing declared `specs.dir`
blocks execution; correct its manifest-relative path without broadening scope
or silently switching the selected Consumer Project.
