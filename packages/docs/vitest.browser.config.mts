import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'

// Opens the built site in a real browser. Build it first: `npm run build`. Uses the installed
// Chrome. Set BROWSER_PATH to use another Chromium, or TEST_BROWSER=firefox for the Firefox of
// Playwright.
export default defineConfig({
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        include: ['test-browser/**/*.spec.ts'],
        globalSetup: 'test-browser/serve.ts',
        testTimeout: 60_000,
        hookTimeout: 60_000,
    },
})
