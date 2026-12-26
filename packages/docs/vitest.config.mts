import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
    plugins: [vue()],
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
        // Vitest empties stylesheets, but the StackBlitz projects need their source
        css: { include: /\?raw$/ },
    },
})
