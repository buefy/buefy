import { availableParallelism } from 'node:os'
import { fileURLToPath, URL } from 'node:url'

import { playwright } from '@vitest/browser-playwright'
import { configDefaults, defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

import { adapterExcludes, adapterOptions } from './test-adapters/vitest-options'
import { emulateCommands } from './test-browser/emulate'
import { commands } from './test-browser/render-on-server'
import { stylesheetCommands } from './test-browser/stylesheets'

const browsers = ['chromium', 'firefox', 'webkit'] as const
const browser = browsers.find((name) => name === (process.env.TEST_BROWSER || 'chromium'))
if (!browser) {
    throw new Error(`TEST_BROWSER has to be one of: ${browsers.join(', ')}`)
}

const chromium = process.env.BROWSER_PATH
    ? { executablePath: process.env.BROWSER_PATH }
    : { channel: 'chrome' }

// Tests in a real browser, for what jsdom can't do: layout, focus, and real key presses
// and clicks. Uses the installed Chrome. Set BROWSER_PATH to use another Chromium, or
// TEST_BROWSER to use the Firefox or WebKit of Playwright.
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
        ...adapterOptions,
        include: ['test-browser/**/*.spec.ts'],
        exclude: [...configDefaults.exclude, ...adapterExcludes],
        // The first test of a run can take a second to open and close a modal, in WebKit on CI
        expect: { poll: { timeout: 3000 } },
        // One process serves the modules of all pages, so with more pages each one waits longer
        maxWorkers: Math.min(8, Math.max(1, availableParallelism() - 1)),
        browser: {
            enabled: true,
            commands: { ...commands, ...emulateCommands, ...stylesheetCommands },
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1200, height: 800 },
            provider: playwright({
                // the pickers use the language for AM and PM, and the time zone for today
                contextOptions: { locale: 'en-US', timezoneId: 'UTC' },
                launchOptions: browser === 'chromium' ? chromium : {},
            }),
            instances: [{ browser }],
        },
    },
})
