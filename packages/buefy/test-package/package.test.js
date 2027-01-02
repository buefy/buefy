// Runs in a copy of this folder in which the packed `buefy` is installed.
// See ../build/test-package.mjs.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { gzipSync } from 'node:zlib'

import { JSDOM } from 'jsdom'
import * as sass from 'sass'
import { build as viteBuild } from 'vite'
import { createApp, createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import webpack from 'webpack'

import { withoutCssParts } from './withoutCssParts.js'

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

/** Bundles each file once, because some tests need the same one. */
const once = (build) => {
    const bundles = new Map()
    return (name) => {
        if (!bundles.has(name)) bundles.set(name, build(name))
        return bundles.get(name)
    }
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

for (const [bundler, bundle] of Object.entries(bundlers)) {
    const build = once(bundle)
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

        it('takes the classes of an adapter', async () => {
            const document = await run(await build('adapter'))
            const button = document.querySelector('#app button')
            assert.equal(button.className, 'btn btn-primary')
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

        // The minifier of webpack 5.114.5 breaks some optional calls (webpack/webpack#24674)
        it('keeps the calls that a minifier could break', async () => {
            const document = await run(await build('clear'))
            const { Event, MouseEvent } = document.defaultView
            const update = () => new Promise((done) => setTimeout(done, 50))
            const input = document.querySelector('.autocomplete input')
            assert.equal(input.value, 'abc')
            document.querySelector('.autocomplete .icon.is-right').click()
            await update()
            assert.equal(input.value, '')

            const tagInput = document.querySelector('.taginput input')
            tagInput.value = 'new'
            tagInput.dispatchEvent(new Event('input', { bubbles: true }))
            await update()
            document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
            await update()
            assert.match(document.querySelector('.taginput .tag')?.textContent ?? '', /new/)
        })
    })
}

/*
 * Most apps have no adapter, and load the names of all parts anyway. Each component that
 * gets parts makes that more, so the limit is for one part. It was 10 bytes, and 134 for BButton, when
 * this test was new. Raise a limit only on purpose.
 */
describe('the cssAdapter option without an adapter', () => {
    const build = async (name, plugins = []) => {
        const { output } = await viteBuild({
            root,
            logLevel: 'error',
            plugins,
            build: {
                write: false,
                rollupOptions: { input: `src/${name}.js`, output: { format: 'iife' } },
            },
        })
        return output[0].code
    }
    const getCost = async (name, parts) => {
        const sizes = [await build(name), await build(name, [withoutCssParts(parts)])]
        const [now, without] = sizes.map((code) => gzipSync(code).length)
        return now - without
    }

    it('leaves out the states of the parts', async () => {
        // the name of a state that nothing else has
        assert.match(await build('adapter'), /hasNumberinput/)
        assert.doesNotMatch(await build('full'), /hasNumberinput/)
    })

    it('costs little for a single component', async () => {
        const cost = await getCost('single')
        assert.ok(cost < 160, `the parts of BButton add ${cost} bytes`)
    })

    it('costs little for each part', async () => {
        const parts = new Set()
        const cost = await getCost('full', parts)
        const each = cost / parts.size
        assert.ok(each < 12, `each of ${parts.size} parts adds ${each.toFixed(1)} bytes`)
    })
})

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

/** Every prop that an app sees as deprecated. Add a prop here when you deprecate it. */
const DEPRECATED_PROPS = {
    BAutocomplete: ['locale'],
    BClockpicker: ['focusable', 'incrementSeconds', 'maxlength', 'tzOffset'],
    BColorpicker: ['closeOnClick', 'locale', 'maxlength'],
    BDatepicker: ['maxlength'],
    BDatetimepicker: ['maxlength'],
    BDialog: [
        'autoFocus',
        'closeButtonAriaLabel',
        'component',
        'content',
        'destroyOnHide',
        'events',
        'fullScreen',
        'hasModalCard',
        'props',
        'renderOnMounted',
        'width',
    ],
    BInput: ['locale'],
    BNotification: ['title'],
    BNumberinput: ['locale', 'maxlength'],
    BOtpinput: ['icon', 'iconPack', 'locale', 'maxlength', 'statusIcon'],
    BSelect: ['locale', 'maxlength', 'statusIcon'],
    BTaginput: ['locale'],
    BTimepicker: ['maxlength', 'tzOffset'],
    BUpload: ['icon', 'iconPack', 'locale', 'maxlength', 'size', 'statusIcon'],
}

/** The same, as TypeScript reads it from the types of the installed package. */
function deprecatedProps() {
    const ts = require('typescript')
    const file = join(root, 'src/deprecated.ts')
    const dts = readFileSync(join(packageDir, 'dist/buefy.d.ts'), 'utf-8')
    const names = [...dts.matchAll(/^export declare const (B\w+):/gm)].map(([, name]) => name)
    const code = [
        `import { ${names.join(', ')} } from 'buefy'`,
        ...names.map(
            (name) => `export declare const ${name}Props: InstanceType<typeof ${name}>['$props']`,
        ),
    ].join('\n')
    const options = {
        strict: true,
        skipLibCheck: true,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        types: [],
    }
    const host = ts.createCompilerHost(options)
    const { fileExists, getSourceFile } = host
    host.fileExists = (path) => path === file || fileExists(path)
    host.getSourceFile = (path, language) =>
        path === file
            ? ts.createSourceFile(path, code, language, true)
            : getSourceFile(path, language)
    const program = ts.createProgram([file], options, host)
    const checker = program.getTypeChecker()

    const found = {}
    for (const statement of program.getSourceFile(file).statements) {
        if (!ts.isVariableStatement(statement)) continue
        const [declaration] = statement.declarationList.declarations
        const deprecated = checker
            .getTypeAtLocation(declaration)
            .getProperties()
            // as editors do: only if every declaration says so
            .filter((property) =>
                property.declarations?.every((node) => ts.getJSDocDeprecatedTag(node)),
            )
            .map((property) => property.name)
        if (deprecated.length) {
            found[declaration.name.text.slice(0, -'Props'.length)] = deprecated.sort()
        }
    }
    return found
}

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
            'dist/css/versions/buefy-no-reset-no-spacing.css',
            'dist/css/versions/buefy-no-reset-no-spacing.min.css',
            'dist/css/versions/buefy-only.css',
            'dist/css/versions/buefy-only.min.css',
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

    it('has a stylesheet without the rules of Bulma', () => {
        const folder = join(packageDir, 'dist/css/versions')
        for (const end of ['.css', '.min.css']) {
            const [only, standalone] = ['only', 'standalone'].map((name) =>
                readFileSync(join(folder, `buefy-${name}${end}`), 'utf-8'),
            )
            // not `assert.match()`, which would print the whole file
            for (const [text, isInOnly] of [
                ['/*! Buefy v', true],
                ['.b-table', true],
                // the file has no source map
                ['sourceMappingURL', false],
                // a variable of Bulma, which an app may have changed
                ['--bulma-navbar-height:', false],
            ]) {
                assert.equal(only.includes(text), isInOnly, `${text} in buefy-only${end}`)
            }
            assert.ok(standalone.includes('--bulma-navbar-height:'))
        }
        const size = kilobytes(readFileSync(join(folder, 'buefy-only.min.css')))
        assert.ok(size < 30, `it is ${size.toFixed(1)} KB`)
    })

    it('has a stylesheet without the spacing helpers, for a layer', () => {
        for (const end of ['.css', '.min.css']) {
            const [noSpacing, noReset] = ['buefy-no-reset-no-spacing', 'buefy-no-reset'].map(
                (name) =>
                    readFileSync(join(packageDir, `dist/css/versions/${name}${end}`), 'utf-8'),
            )
            for (const [text, isInNoSpacing] of [
                ['/*! Buefy v', true],
                ['.b-table', true],
                ['.mt-4', false],
                // Tailwind warns about it in a layer
                ['@charset', false],
            ]) {
                assert.equal(noSpacing.includes(text), isInNoSpacing, `${text} in ${end}`)
                assert.ok(noReset.includes(text))
            }
        }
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

    it('compiles a palette of Realtime Colors, as in the docs', () => {
        const palette = {
            'primary.hex': '#2f27ce',
            'accent.hex': '#433bff',
            'secondary.hex': '#dedcff',
            'secondaryFg.hex': '#050315',
            'bgL.hex': '#fbfbfe',
            'textL.hex': '#050315',
            'bgD.hex': '#010104',
            'textD.hex': '#ebe9fc',
        }
        // the website does the same
        const code = readFileSync(join(root, 'src/realtime-colors.txt'), 'utf-8').replace(
            /\$\{(.+?)\}/g,
            (text, name) => palette[name] ?? text,
        )
        const { css } = sass.compileString(code, {
            loadPaths: [join(root, 'node_modules')],
            quietDeps: true,
        })
        for (const text of ['.button.is-primary', '.button.is-secondary', '--bulma-link-h: 242']) {
            assert.ok(css.includes(text), text)
        }
        // the light and dark colors come last, and a theme of the app wins over the system
        const themes = css.matchAll(/([^{}]+) \{\s+--bulma-scheme-main: (#\w+);/g)
        assert.deepEqual(
            Array.from(themes, ([, selector, color]) => [selector.trim(), color]),
            [
                [':root', '#fbfbfe'],
                [':root', '#010104'],
                ['[data-theme=light]', '#fbfbfe'],
                ['[data-theme=dark]', '#010104'],
            ],
        )
        assert.match(
            css,
            /@media \(prefers-color-scheme: dark\) \{\s+:root \{\s+--bulma-scheme-main: #/,
        )
        assert.ok(!css.includes('${'))
    })

    it('shows what is deprecated, and nothing else, in editors', () => {
        assert.deepEqual(deprecatedProps(), DEPRECATED_PROPS)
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

// Lightning CSS, which Vite uses, rewrites selectors that older browsers don't know (#4834)
it('mirrors by direction and not by language, after Vite minified the styles', async () => {
    const { output } = await viteBuild({
        root,
        logLevel: 'error',
        build: {
            write: false,
            // without `:dir()`; the default of a later Vite may have it
            cssTarget: ['chrome111', 'safari16.4'],
            rollupOptions: { input: join(packageDir, 'dist/css/buefy.css') },
        },
    })
    const css = String(output.find(({ fileName }) => fileName.endsWith('.css')).source)
    // not `assert.match()`, which would print the whole file
    assert.ok(!css.includes(':lang('), 'a rule depends on the language')

    // the arrow between the items of a breadcrumb, which has a rule of its own there
    const rule = /[}]([^{}]+) li ?\+ ?li:{1,2}before\{content:"(?:←|\\2190)"/
    const [, selector] = css.match(rule) ?? []
    assert.ok(selector, 'the rule for right-to-left pages is missing')
    const mirrored = (attributes, body) => {
        const { document } = new JSDOM(`<!doctype html><html ${attributes}>${body}`).window
        return document.querySelector('nav').matches(selector)
    }
    const nav = '<nav class="breadcrumb has-arrow-separator"></nav>'
    const ltr = `<div dir="ltr">${nav}</div>`
    const rtl = `<div dir="rtl">${nav}</div>`
    assert.equal(mirrored('lang="en" dir="rtl"', nav), true)
    assert.equal(mirrored('lang="ar" dir="rtl"', nav), true)
    assert.equal(mirrored('lang="ar"', nav), false)
    assert.equal(mirrored('lang="ar" dir="rtl"', ltr), false)
    assert.equal(mirrored('lang="en" dir="ltr"', rtl), true)
    assert.equal(mirrored('dir="rtl"', `<div dir="ltr">${rtl}</div>`), true)
})

function runVueTsc(files, compilerOptions = {}) {
    const vueTsc = require.resolve('vue-tsc/bin/vue-tsc.js')
    const configPath = join(root, 'tsconfig.global-types.tmp.json')
    writeFileSync(
        configPath,
        JSON.stringify({
            compilerOptions: {
                target: 'es2022',
                module: 'esnext',
                moduleResolution: 'bundler',
                strict: true,
                skipLibCheck: true,
                noEmit: true,
                ...compilerOptions,
            },
            files,
        }),
    )
    try {
        execFileSync(process.execPath, [vueTsc, '-p', configPath, '--noEmit'], {
            cwd: root,
            encoding: 'utf-8',
        })
        return { status: 0, output: '' }
    } catch (error) {
        return { status: error.status ?? 1, output: `${error.stdout ?? ''}${error.stderr ?? ''}` }
    } finally {
        rmSync(configPath, { force: true })
    }
}

describe('global component types', () => {
    it('ships global.d.ts matching the components registered by app.use(Buefy)', async () => {
        const globalDtsPath = join(packageDir, 'global.d.ts')
        assert.ok(existsSync(globalDtsPath), 'global.d.ts missing from package')
        const globalDts = readFileSync(globalDtsPath, 'utf-8')
        const declared = [...globalDts.matchAll(/^\s+(B[A-Za-z0-9_]+):/gm)].map((m) => m[1]).sort()
        const matched = [
            ...globalDts.matchAll(
                /^\s+([A-Za-z0-9_]+): \(typeof import\('buefy'\)\)\['([A-Za-z0-9_]+)'\]$/gm,
            ),
        ]
        assert.equal(matched.length, declared.length)
        for (const [, key, exported] of matched) {
            assert.equal(key, exported, `global.d.ts entry ${key} points to ${exported}`)
        }

        const { default: Buefy } = await import('buefy')
        const app = createApp({})
        app.use(Buefy)
        const registered = Object.keys(app._context.components).sort()

        assert.deepEqual(declared, registered)
        assert.ok(!declared.includes('BSnackbar'))
        assert.ok(!declared.includes('BToast'))
    })

    it('leaves GlobalComponents unchanged when not opted in', () => {
        const result = runVueTsc([
            'src/global-types/global-off.ts',
            'src/global-types/global-off.vue',
        ])
        assert.equal(result.status, 0, result.output)
    })

    it('checks global component props when enabled via tsconfig types', () => {
        const valid = runVueTsc(
            ['src/global-types/global-on.ts', 'src/global-types/global-valid.vue'],
            { types: ['buefy/global'] },
        )
        assert.equal(valid.status, 0, valid.output)

        const invalid = runVueTsc(['src/global-types/global-invalid.vue'], {
            types: ['buefy/global'],
        })
        assert.notEqual(invalid.status, 0, 'expected wrong prop type error')
        assert.match(invalid.output, /TS2322/)
        assert.match(invalid.output, /boolean/)
    })

    it('works with triple-slash reference and type-only import', () => {
        const viaRef = runVueTsc([
            'src/global-types/ref.d.ts',
            'src/global-types/global-invalid.vue',
        ])
        assert.notEqual(viaRef.status, 0, 'expected wrong prop type error')
        assert.match(viaRef.output, /TS2322/)

        const viaImport = runVueTsc([
            'src/global-types/import-type.ts',
            'src/global-types/global-invalid.vue',
        ])
        assert.notEqual(viaImport.status, 0, 'expected wrong prop type error')
        assert.match(viaImport.output, /TS2322/)
    })

    it('works with duplicate component declarations and other global properties (#4232)', () => {
        const result = runVueTsc(
            [
                'src/global-types/components.d.ts',
                'src/global-types/MyWidget.vue',
                'src/global-types/compat.vue',
            ],
            { types: ['buefy/global'] },
        )
        assert.notEqual(result.status, 0, 'expected wrong prop type errors')
        assert.doesNotMatch(result.output, /TS2717/)
        assert.doesNotMatch(result.output, /\$router/)
        assert.doesNotMatch(result.output, /\$buefy/)
        const errors = result.output.match(/TS2322/g) ?? []
        assert.equal(errors.length, 2, result.output)
    })

    it('works with a full Nuxt / unplugin-vue-components style declaration list', () => {
        const globalDts = readFileSync(join(packageDir, 'global.d.ts'), 'utf-8')
        const names = [...globalDts.matchAll(/^\s+(B[A-Za-z0-9_]+):/gm)].map((m) => m[1])
        const fullListPath = join(root, 'src/global-types/full-components.tmp.d.ts')
        const entries = names.map((name) => `        ${name}: typeof import("buefy")['${name}']`)
        writeFileSync(
            fullListPath,
            [
                'export {}',
                "declare module 'vue' {",
                '    export interface GlobalComponents {',
                ...entries,
                '    }',
                '}',
                '',
            ].join('\n'),
        )
        try {
            const result = runVueTsc([fullListPath, 'src/global-types/global-invalid.vue'], {
                types: ['buefy/global'],
            })
            assert.notEqual(result.status, 0, 'expected wrong prop type error')
            assert.doesNotMatch(result.output, /TS2717/)
            assert.match(result.output, /TS2322/)
        } finally {
            rmSync(fullListPath, { force: true })
        }
    })

    it('works with nodenext module resolution', () => {
        const nodenext = {
            module: 'nodenext',
            moduleResolution: 'nodenext',
        }

        const viaTsconfig = runVueTsc(['src/global-types/global-invalid.vue'], {
            ...nodenext,
            types: ['buefy/global'],
        })
        assert.notEqual(viaTsconfig.status, 0, 'expected wrong prop type error')
        assert.match(viaTsconfig.output, /TS2322/)

        const viaRef = runVueTsc(
            ['src/global-types/ref.d.ts', 'src/global-types/global-invalid.vue'],
            nodenext,
        )
        assert.notEqual(viaRef.status, 0, 'expected wrong prop type error')
        assert.match(viaRef.output, /TS2322/)

        const viaImport = runVueTsc(
            ['src/global-types/import-type.ts', 'src/global-types/global-invalid.vue'],
            nodenext,
        )
        assert.notEqual(viaImport.status, 0, 'expected wrong prop type error')
        assert.match(viaImport.output, /TS2322/)
    })
})
