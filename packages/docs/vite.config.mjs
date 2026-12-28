import * as fs from 'node:fs'
import * as path from 'node:path'
import * as util from 'node:util'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

import { playgroundPlugin } from './src/examples/playgroundPlugin'
import { learnBudgetPlugin } from './src/learn/budgetPlugin'
import { learnRuntimePlugin } from './src/learn/runtimePlugin'
import { pagesPlugin } from './src/router/pagesPlugin'
import { searchBudgetPlugin } from './src/search/budgetPlugin'
import { searchIndexPlugin } from './src/search/indexPlugin'
import { chooseRange, fetchPublished } from './src/utils/buefyRange'
import { supportersPlugin } from './src/supporters/vitePlugin'

const readFile = util.promisify(fs.readFile)
const { version: buefyVersion } = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8'),
)

// Plugin to copy font files to public directory
const copyFontsPlugin = () => ({
    name: 'copy-fonts',
    configureServer() {
        // Copy FontAwesome fonts from root node_modules
        const faSrc = path.resolve(
            __dirname,
            '../../node_modules/@fortawesome/fontawesome-free/webfonts',
        )
        const faDest = path.resolve(__dirname, 'public/webfonts')

        // Copy files if source directories exist
        if (fs.existsSync(faSrc)) {
            if (!fs.existsSync(faDest)) fs.mkdirSync(faDest, { recursive: true })
            const faFiles = fs.readdirSync(faSrc).filter((file) => /\.(woff2?|eot|ttf)$/.test(file))
            faFiles.forEach((file) => {
                const srcFile = path.join(faSrc, file)
                const destFile = path.join(faDest, file)
                if (
                    !fs.existsSync(destFile) ||
                    fs.statSync(srcFile).mtime > fs.statSync(destFile).mtime
                ) {
                    fs.copyFileSync(srcFile, destFile)
                }
            })
        }
    },
})

/** Like `netlify.toml`. */
const headers = { 'Cross-Origin-Opener-Policy': 'same-origin-allow-popups' }

// https://vitejs.dev/config/
export default defineConfig(async ({ command }) => ({
    define: {
        // Only a build asks npm. In development the examples install this very version.
        __BUEFY_RANGE__: JSON.stringify(
            chooseRange(buefyVersion, command === 'build' ? await fetchPublished() : null),
        ),
    },
    plugins: [
        vue(),
        copyFontsPlugin(),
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
        alias: [
            // we need the Vue runtime including the template compiler. Only for `vue` itself,
            // because the compiler of the Playground also imports `vue/compiler-sfc`.
            { find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js' },
            { find: '@/', replacement: `${path.resolve(__dirname, 'src')}/` },
        ],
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
        rollupOptions: {
            output: {
                assetFileNames: (assetInfo) => {
                    // Keep font files in their expected directories
                    if (assetInfo.name && /\.(woff|woff2|eot|ttf)$/.test(assetInfo.name)) {
                        if (assetInfo.name.includes('materialdesign')) {
                            return 'fonts/[name][extname]'
                        }
                        if (assetInfo.name.includes('fa-')) {
                            return 'webfonts/[name][extname]'
                        }
                        return 'fonts/[name][extname]'
                    }
                    return 'assets/[name]-[hash][extname]'
                },
            },
        },
    },
}))
