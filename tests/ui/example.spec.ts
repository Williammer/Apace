import { test, expect } from '@playwright/test'

// ── Generated browser smoke example ──

test('has title', async ({ page }) => {
  await page.goto(
    'data:text/html,<title>Playwright Smoke</title><main>Ready</main>',
  )

  await expect(page).toHaveTitle(/Playwright Smoke/)
})
