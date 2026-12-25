import { fileURLToPath, URL } from 'node:url'

import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

import { commands } from './test-browser/render-on-server'

// Tests in a real browser, for what jsdom can't do: layout, focus, and real key presses
// and clicks. Uses the installed Chrome. Set BROWSER_PATH to use another Chromium.
export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: [
            // the tests have templates, which need the compiler
            { find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js' },
        ],
    },
    css: {
        preprocessorOptions: {
            scss: {
                loadPaths: [fileURLToPath(new URL('../../node_modules', import.meta.url))],
                quietDeps: true,
                silenceDeprecations: ['if-function'],
            },
        },
    },
    esbuild: { target: 'esnext' },
    optimizeDeps: {
        // found late otherwise, which reloads the page during the tests
        include: ['vue/dist/vue.esm-bundler.js'],
        esbuildOptions: { target: 'esnext' },
    },
    test: {
        include: ['test-browser/**/*.spec.ts'],
        browser: {
            enabled: true,
            commands,
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1200, height: 800 },
            provider: playwright({
                // the pickers use the language for AM and PM, and the time zone for today
                contextOptions: { locale: 'en-US', timezoneId: 'UTC' },
                launchOptions: process.env.BROWSER_PATH
                    ? { executablePath: process.env.BROWSER_PATH }
                    : { channel: 'chrome' },
            }),
            instances: [{ browser: 'chromium' }],
        },
    },
})
