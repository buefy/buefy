import esbuild from 'rollup-plugin-esbuild'
import node from '@rollup/plugin-node-resolve'
import cjs from '@rollup/plugin-commonjs'
import terser from '@rollup/plugin-terser'
import vue from '@vitejs/plugin-vue'
import { codecovRollupPlugin } from '@codecov/rollup-plugin'

import fs from 'node:fs'
import path from 'node:path'

import pack from '../../package.json' with { type: 'json' }

const bannerTxt = `/*! Buefy v${pack.version} | MIT License | github.com/buefy/buefy */`

const baseFolder = './src/'
const componentsFolder = 'components/'

const components = fs
    .readdirSync(baseFolder + componentsFolder)
    .filter((f) => fs.statSync(path.join(baseFolder + componentsFolder, f)).isDirectory())

const entries = {
    index: './src/index.ts',
    helpers: './src/utils/helpers.ts',
    config: './src/utils/ConfigComponent.ts',
    ...components.reduce((obj, name) => {
        obj[name] = baseFolder + componentsFolder + name + `/index.ts`
        return obj
    }, {}),
}

const capitalize = (s) => {
    if (typeof s !== 'string') return ''
    return s.charAt(0).toUpperCase() + s.slice(1)
}

const vuePluginConfig = {
    template: {
        isProduction: true,
        compilerOptions: {
            whitespace: 'condense',
        },
    },
}

// Codecov bundle analysis. Uploads only when CODECOV_TOKEN is set (CI on
// buefy/buefy), so local and fork builds are unaffected.
const codecov = (bundleName) =>
    codecovRollupPlugin({
        enableBundleAnalysis: !!process.env.CODECOV_TOKEN,
        bundleName,
        uploadToken: process.env.CODECOV_TOKEN || undefined,
        telemetry: false,
    })

const esbuildConfig = {
    sourceMap: false,
    minify: false,
    target: 'es2015',
}

export default () => {
    const mapComponent = (name) => {
        return [
            {
                input: baseFolder + componentsFolder + `${name}/index.ts`,
                external: ['vue'],
                output: {
                    format: 'umd',
                    name: capitalize(name),
                    file: `dist/components/${name}/index.js`,
                    banner: bannerTxt,
                    exports: 'named',
                    globals: {
                        vue: 'Vue',
                    },
                },
                plugins: [
                    node({
                        extensions: ['.vue', '.js'],
                    }),
                    esbuild(esbuildConfig),
                    vue(vuePluginConfig),
                    cjs(),
                ],
            },
        ]
    }

    let config = [
        {
            input: entries,
            external: ['vue'],
            output: {
                format: 'esm',
                dir: 'dist/esm',
            },
            plugins: [
                node({
                    extensions: ['.vue', '.js'],
                }),
                esbuild(esbuildConfig),
                vue(vuePluginConfig),
                cjs(),
            ],
        },
        {
            input: entries,
            external: ['vue'],
            output: {
                format: 'cjs',
                dir: 'dist/cjs',
                exports: 'named',
                // In Node's ES modules, the default import of a CommonJS file is its
                // whole `exports`. This makes `app.use(Buefy)` work there (#4516).
                outro: (chunk) =>
                    chunk.fileName === 'index.js'
                        ? 'exports.install = exports.default.install;'
                        : '',
            },
            plugins: [
                node({
                    extensions: ['.vue', '.js'],
                }),
                esbuild(esbuildConfig),
                vue(vuePluginConfig),
                cjs(),
            ],
        },
        {
            input: 'src/index.ts',
            external: ['vue'],
            output: {
                format: 'umd',
                name: capitalize('buefy'),
                file: 'dist/buefy.js',
                exports: 'named',
                banner: bannerTxt,
                globals: {
                    vue: 'Vue',
                },
            },
            plugins: [
                node({
                    extensions: ['.vue', '.js'],
                }),
                esbuild(esbuildConfig),
                vue(vuePluginConfig),
                cjs(),
            ],
        },
        {
            input: 'src/index.ts',
            external: ['vue'],
            output: {
                format: 'esm',
                file: 'dist/buefy.esm.js',
                banner: bannerTxt,
            },
            plugins: [
                node({
                    extensions: ['.vue', '.js'],
                }),
                esbuild(esbuildConfig),
                vue(vuePluginConfig),
                cjs(),
            ],
        },
        // individual components
        ...components.map((f) => mapComponent(f)).reduce((r, a) => r.concat(a), []),
    ]

    if (process.env.MINIFY === 'true') {
        config = config.filter((c) => !!c.output.file)
        config.forEach((c) => {
            c.output.file = c.output.file.replace(/\.js/g, '.min.js')
            c.plugins.push(
                terser({
                    format: {
                        comments: '/^!/',
                    },
                }),
            )
        })
        // the minified UMD bundle is what CDN users load
        config
            .find((c) => c.output.file === 'dist/buefy.min.js')
            .plugins.push(codecov('buefy-umd-min'))
    } else {
        // the ESM build with one entry per component is what bundlers consume
        config[0].plugins.push(codecov('buefy-esm'))
    }
    return config
}
