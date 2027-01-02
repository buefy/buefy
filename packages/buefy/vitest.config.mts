import { fileURLToPath, URL } from 'node:url'

import { configDefaults, defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

import { adapterExcludes, adapterOptions } from './test-adapters/vitest-options'

// Each test file runs in a process of its own, which loads jsdom, Vue and Vitest again. With this
// cache, Node.js compiles them only once. Coverage is less precise with it.
if (!process.argv.some((argument) => argument.startsWith('--coverage'))) {
    process.env.NODE_COMPILE_CACHE ??= fileURLToPath(
        new URL('../../node_modules/.cache/node-compile', import.meta.url),
    )
}

export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@components': fileURLToPath(new URL('./src/components', import.meta.url)),
            '@utils': fileURLToPath(new URL('./src/utils', import.meta.url)),
        },
    },
    test: {
        ...adapterOptions,
        include: ['src/**/*.spec.ts', 'test-adapters/**/*.spec.ts'],
        exclude: [...configDefaults.exclude, 'src/types/*', ...adapterExcludes],
        // Files with `@vitest-environment node` don't wait for jsdom. They can't see what code does
        // with a `window`, so remove that line when what they test starts to use the page.
        environment: 'jsdom',
        // Some tests compile Sass or many templates first. On a busy computer, that alone can take
        // longer than the defaults of 5 and 10 seconds.
        testTimeout: 30_000,
        hookTimeout: 30_000,
        // used by `npm run coverage` (CI uploads lcov to Codecov)
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{ts,vue}'],
            exclude: ['src/**/*.spec.ts', 'src/types/**'],
            reporter: ['text-summary', 'lcov'],
        },
    },
})
