import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/ui',
  reporter: [['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure', baseURL: 'http://localhost:5199' },
  // Dedicated port + strictPort: the default 5173 is often taken by another project's
  // dev server, and a silent fallback to the next port would hide that. A listener
  // Playwright didn't start fails loudly instead of being silently reused.
  webServer: {
    command: 'npm run dev -- --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: false,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
