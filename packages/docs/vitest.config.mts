import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
    // Pictures keep their address. As imports, `/static/…` paths fail on Windows
    plugins: [vue({ template: { transformAssetUrls: false } })],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
            // The library's source, so that it doesn't have to be built first
            buefy: fileURLToPath(new URL('../buefy/src/index.ts', import.meta.url)),
        },
    },
    test: {
        include: ['src/**/*.spec.ts'],
        environment: 'jsdom',
        setupFiles: 'src/testSetup.ts',
        // The Learn tests compile whole projects, which can take over 5 seconds on a busy machine
        testTimeout: 30_000,
        // Vitest empties stylesheets, but the StackBlitz projects need their source
        css: { include: /\?raw$/ },
    },
})
