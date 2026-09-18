import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test-setup.ts'],
    // Base UI tooltips open with a ~400ms group delay — waitFor needs room beyond the default
    testTimeout: 8000,
    coverage: {
      provider: 'v8',
      include: ['src/components/**'],
      thresholds: { lines: 90, branches: 85, functions: 95, statements: 90 },
    },
  },
})
