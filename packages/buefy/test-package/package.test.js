// Runs in a copy of this folder in which the packed `buefy` is installed.
// See ../build/test-package.mjs.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { gzipSync } from 'node:zlib'

import { JSDOM } from 'jsdom'
import * as sass from 'sass'
import { build as viteBuild } from 'vite'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import webpack from 'webpack'

const require = createRequire(import.meta.url)
const root = import.meta.dirname
const packageDir = join(root, 'node_modules/buefy')

const bundlers = {
    async vite(name) {
        await viteBuild({
            root,
            logLevel: 'error',
            build: {
                outDir: 'dist/vite',
                emptyOutDir: false,
                rollupOptions: {
                    input: `src/${name}.js`,
                    output: { format: 'iife', entryFileNames: '[name].js' },
                },
            },
        })
        return readFileSync(join(root, `dist/vite/${name}.js`), 'utf-8')
    },
    async webpack(name) {
        const stats = await new Promise((done, fail) => {
            webpack(
                {
                    mode: 'production',
                    context: root,
                    entry: `./src/${name}.js`,
                    output: { path: resolve(root, 'dist/webpack'), filename: `${name}.js` },
                    performance: { hints: false },
                },
                (error, result) => (error ? fail(error) : done(result)),
            )
        })
        assert.ok(!stats.hasErrors(), stats.toString({ all: false, errors: true }))
        return readFileSync(join(root, `dist/webpack/${name}.js`), 'utf-8')
    },
}

/** Runs a bundle in a page, and returns the page's document. */
async function run(code) {
    const errors = []
    const dom = new JSDOM('<!doctype html><div id="app"></div>', {
        runScripts: 'outside-only',
        pretendToBeVisual: true, // has requestAnimationFrame, which Vue's transitions use
    })
    dom.window.console.error = (...args) => errors.push(args)
    dom.window.eval(code)
    await new Promise((done) => setTimeout(done, 50))
    assert.deepEqual(errors, [])
    return dom.window.document
}

const kilobytes = (code) => gzipSync(code).length / 1024

for (const [bundler, build] of Object.entries(bundlers)) {
    describe(bundler, () => {
        it('bundles the full plugin', async () => {
            const document = await run(await build('full'))
            assert.equal(document.querySelector('#app button.is-primary')?.textContent, 'Save')
            assert.match(document.querySelector('.toast')?.textContent ?? '', /Saved/)
        })

        it('bundles a single component', async () => {
            const document = await run(await build('single'))
            assert.equal(document.querySelector('#app button.is-primary')?.textContent, 'Save')
        })

        it('leaves out unused components', async () => {
            const size = kilobytes(await build('single')) - kilobytes(await build('vue'))
            assert.ok(size < 7, `one BButton adds ${size.toFixed(1)} KB`)
        })

        it('sets options without unused components', async () => {
            const code = await build('options')
            const document = await run(code)
            assert.ok(document.querySelector('#app button.is-rounded'))
            const size = kilobytes(code) - kilobytes(await build('single'))
            assert.ok(size < 1.5, `BuefyOptions adds ${size.toFixed(1)} KB`)
        })
    })
}

describe('script tag', () => {
    it('adds the plugin to the page', async () => {
        const files = ['vue/dist/vue.global.prod.js', 'buefy/dist/buefy.min.js']
        const scripts = files.map((file) => readFileSync(join(root, 'node_modules', file), 'utf-8'))
        const app = `Vue.createApp({ template: '<b-button type="is-primary">Save</b-button>' })
            .use(Buefy.default)
            .mount('#app')`
        const document = await run([...scripts, app].join('\n'))
        assert.equal(document.querySelector('#app button.is-primary')?.textContent, 'Save')
    })
})

describe('node', () => {
    it('imports named exports', async () => {
        const { BButton, useToast } = await import('buefy')
        assert.equal(BButton.name, 'BButton')
        assert.equal(typeof useToast, 'function')
    })

    it('imports the plugin as the default export', async () => {
        const { default: Buefy } = await import('buefy')
        const app = createSSRApp({ template: '<b-button type="is-primary">Save</b-button>' })
        app.use(Buefy)
        assert.match(await renderToString(app), /<button class="button is-primary".*Save/)
    })

    // not a unit test, because newer Vue versions compile the source differently for a server
    it('marks the selected options of BSelect, but not the placeholder with `multiple`', async () => {
        const { default: Buefy } = await import('buefy')
        const selected = async (attributes, value) => {
            const template = `<b-select v-model="value" placeholder="Choose" ${attributes}>
                <option value="a">A</option><option value="b">B</option>
            </b-select>`
            const app = createSSRApp({ template, data: () => ({ value }) }).use(Buefy)
            const { document } = new JSDOM(await renderToString(app)).window
            return Array.from(document.querySelectorAll('[selected]'), (el) => el.textContent)
        }
        assert.deepEqual(await selected('', 'b'), ['B'])
        assert.deepEqual(await selected('', null), ['Choose'])
        assert.deepEqual(await selected('multiple', ['a', 'b']), ['A', 'B'])
        assert.deepEqual(await selected('multiple', null), [])
    })

    it('requires the plugin and named exports', () => {
        const buefy = require('buefy')
        assert.equal(typeof buefy.default.install, 'function')
        assert.equal(buefy.BButton.name, 'BButton')
    })
})

describe('files', () => {
    it('has every file that package.json points to', () => {
        const pack = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf-8'))
        for (const field of ['main', 'module', 'unpkg', 'typings']) {
            assert.ok(existsSync(join(packageDir, pack[field])), `${field}: ${pack[field]}`)
        }
    })

    it('has the files that the docs mention', () => {
        for (const file of [
            'dist/css/buefy.css',
            'dist/css/buefy.min.css',
            'dist/buefy.esm.js',
            'dist/buefy.min.js',
            'dist/components/collapse/index.js',
            'dist/css/versions/buefy-no-reset.css',
            'dist/esm/index.js',
        ]) {
            assert.ok(existsSync(join(packageDir, file)), file)
        }
    })

    it('compiles the Sass entry point', () => {
        const { css } = sass.compile(join(root, 'src/app.scss'), {
            loadPaths: [join(root, 'node_modules')],
            quietDeps: true,
            silenceDeprecations: ['import', 'global-builtin'],
        })
        assert.match(css, /\.b-table/)
    })

    it('compiles only some components, as in the docs', () => {
        const { css } = sass.compile(join(root, 'src/parts.scss'), {
            loadPaths: [join(root, 'node_modules')],
        })
        for (const selector of [
            '.button.is-primary',
            '.input',
            '.field.is-grouped',
            '.modal',
            '.icon',
        ]) {
            assert.ok(css.includes(selector), selector)
        }
        for (const selector of ['.b-table', '.navbar', '.columns', '.has-background-primary']) {
            assert.ok(!css.includes(selector), selector)
        }
        const size = kilobytes(css)
        assert.ok(size < 40, `it is ${size.toFixed(1)} KB`)
    })

    // The second one is for Node without a bundler
    for (const resolution of ['bundler', 'nodenext']) {
        it(`has types for ${resolution}`, () => {
            const tsc = require.resolve('typescript/bin/tsc')
            // `--types` leaves out the other `@types` packages of the bundlers, whose newest
            // versions may not work with this TypeScript. The option can't be empty.
            const module = resolution === 'bundler' ? 'esnext' : resolution
            const options = `--noEmit --strict --types estree --target es2022 --module ${module} --moduleResolution ${resolution}`
            try {
                execFileSync(process.execPath, [tsc, ...options.split(' '), 'src/types.ts'], {
                    cwd: root,
                    encoding: 'utf-8',
                })
            } catch (error) {
                assert.fail(error.stdout)
            }
        })
    }
})
