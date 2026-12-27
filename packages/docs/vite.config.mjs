import * as fs from 'node:fs'
import * as path from 'node:path'
import * as util from 'node:util'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

import { pagesPlugin } from './src/router/pagesPlugin'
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
        supportersPlugin(),
        pagesPlugin(),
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
    resolve: {
        alias: {
            // we need the Vue runtime including the template compiler
            vue: 'vue/dist/vue.esm-bundler.js',
            '@/': `${path.resolve(__dirname, 'src')}/`,
        },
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
        include: ['lodash'],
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
