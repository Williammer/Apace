import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig(() => ({
  plugins: [react()],
  // vitest only (vite build must keep the modern build): the modern ESM build can't
  // spin pdf.js's fake worker under vitest; the legacy build's node path can
  ...(process.env.VITEST
    ? {
        resolve: {
          alias: [
            {
              find: /^pdfjs-dist$/,
              replacement: 'pdfjs-dist/legacy/build/pdf.mjs',
            },
          ],
        },
      }
    : {}),
  test: {
    environment: 'node',
    // scope the app suite to app code — the design-system workspace runs its own vitest (jsdom)
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      // An explicit include reports untested files too (0% rows) instead of silently omitting them
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.ts'],
      // Ratchet: only src/lib is gated (components/routes are 0% — global thresholds would insta-fail).
      // autoUpdate rewrites these numbers upward as coverage grows, so they only ever ratchet up.
      thresholds: {
        autoUpdate: true,
        'src/lib/**/*.ts': { lines: 28.24, branches: 16.18 },
      },
    },
  },
}))
