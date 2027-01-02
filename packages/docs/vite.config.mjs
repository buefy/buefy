import * as fs from 'node:fs'
import * as path from 'node:path'
import * as util from 'node:util'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

import { playgroundPlugin } from './src/examples/playgroundPlugin'
import { iconsPlugin } from './src/icons/iconsPlugin'
import { learnBudgetPlugin } from './src/learn/budgetPlugin'
import { learnRuntimePlugin } from './src/learn/runtimePlugin'
import { pagesPlugin } from './src/router/pagesPlugin'
import { searchBudgetPlugin } from './src/search/budgetPlugin'
import { searchIndexPlugin } from './src/search/indexPlugin'
import { chooseRange, fetchPublished } from './src/utils/buefyRange'
import { measureBundle } from './src/utils/measureBundle'
import { supportersPlugin } from './src/supporters/vitePlugin'

const readFile = util.promisify(fs.readFile)
const { version: buefyVersion } = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8'),
)

/** Like `netlify.toml`. */
const headers = { 'Cross-Origin-Opener-Policy': 'same-origin-allow-popups' }

// https://vitejs.dev/config/
export default defineConfig(async ({ command }) => ({
    define: {
        // Only a build asks npm. In development the examples install this very version.
        __BUEFY_RANGE__: JSON.stringify(
            chooseRange(buefyVersion, command === 'build' ? await fetchPublished() : null),
        ),
        ...(command === 'build' && {
            __BUNDLE_SIZES__: JSON.stringify(measureBundle(path.resolve(__dirname, '..'))),
        }),
    },
    plugins: [
        vue(),
        iconsPlugin(path.resolve(__dirname, '..')),
        playgroundPlugin(),
        supportersPlugin(),
        pagesPlugin(),
        searchIndexPlugin(path.resolve(__dirname, 'src')),
        searchBudgetPlugin(),
        learnBudgetPlugin(),
        learnRuntimePlugin(path.resolve(__dirname, '..')),
        {
            // replaces `buefy` with the path to the source code so that we do not
            // have to run `npm run build` every time we edit Buefy code during
            // development
            name: 'link-buefy-src',
            apply: 'serve', // development only
            resolveId: {
                order: 'pre', // otherwise, IDs become "plugin-vue:export-helper"
                handler(id) {
                    if (id === 'buefy') {
                        return path.resolve(__dirname, '../buefy/src/index.ts')
                    }
                },
            },
        },
    ],
    server: { headers },
    preview: { headers },
    resolve: {
        alias: [{ find: '@/', replacement: `${path.resolve(__dirname, 'src')}/` }],
        extensions: ['.vue', '.js', '.ts', '.json'],
    },
    css: {
        preprocessorOptions: {
            scss: {
                // Suppress deprecation warnings from external libraries
                silenceDeprecations: ['import', 'global-builtin'],
            },
        },
    },
    assetsInclude: ['**/*.woff', '**/*.woff2', '**/*.eot', '**/*.ttf'],
    optimizeDeps: {
        // Those of the Playground are found late otherwise, which reloads the page
        include: [
            'lodash',
            '@codemirror/autocomplete',
            '@codemirror/commands',
            '@codemirror/lang-css',
            '@codemirror/lang-html',
            '@codemirror/lang-javascript',
            '@codemirror/lang-vue',
            '@codemirror/language',
            '@codemirror/lint',
            '@codemirror/state',
            '@codemirror/view',
            '@lezer/highlight',
        ],
        esbuildOptions: {
            target: 'esnext',
        },
    },
    build: {
        target: 'esnext',
    },
}))
