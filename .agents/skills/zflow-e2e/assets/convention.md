# Playwright convention (default when the repo has none)

- Load `references/test-case-style.md` for generation rules; record the confirmed
  consumer profile first and accept user override files or links.
- Reuse consumer `playwright.config.*` and project fixtures; prefer `e2e/**/*.spec.ts`
  and one spec per journey/feature aligned with Case IDs when no repo convention exists.
- Default structure: page objects/POM (`PascalCase.page.ts` exposing `getByRole`
  locators/actions), fixtures for setup/teardown, and specs for journey steps and
  source-grounded Oracle assertions.
- For session-bound borrowed Chrome (`cdpTestDetails` / `createCdpTest`), apply
  the exact opt-in and admission rules in `references/cdp.md`; keep Fresh specs
  on ordinary fixtures.
