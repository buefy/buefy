// @vitest-environment node
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { CssAdapterFunction } from '../../src'
import { setAppOptions } from '../../src/utils/appConfig'
import type { BuefyConfigOptions } from '../../src/utils/config'
import type { CheckboxButtonValues } from '../../src/utils/cssStates'
import { defineCssAdapter } from '../../src/utils/defineCssAdapter'
import { useBuefyClass } from '../../src/utils/useBuefyClass'

/*
 * A component with `<script setup>` in a production build, where its template is a part of `setup()`
 * and nothing outside can read its values. Vitest compiles components in another way.
 */

type Entry = typeof import('./app')

const packageDir = fileURLToPath(new URL('../..', import.meta.url))
let folder: string | undefined

const load = async (ssr: boolean): Promise<Entry> => {
    const name = ssr ? 'server' : 'browser'
    await build({
        configFile: false,
        root: packageDir,
        logLevel: 'warn',
        plugins: [vue()],
        build: {
            ssr,
            target: 'esnext',
            lib: {
                entry: fileURLToPath(new URL('./app.ts', import.meta.url)),
                formats: ['es'],
            },
            outDir: folder,
            emptyOutDir: false,
            rollupOptions: {
                external: [/^vue($|\/)/],
                output: { entryFileNames: `${name}.mjs` },
            },
        },
    })
    return import(/* @vite-ignore */ pathToFileURL(`${folder}/${name}.mjs`).href)
}

const adapter: CssAdapterFunction = ({ name, state }) => [
    name,
    ...Object.entries(state).map(([key, value]) => `${key}:${value}`),
]

let server: Entry
let browser: Entry

beforeAll(async () => {
    // next to Vue, so that the built files get the same copy of it as the test
    const vuePackage = createRequire(import.meta.url).resolve('vue/package.json')
    folder = await mkdtemp(join(vuePackage, '../../.setup-test-'))
    const { window } = new JSDOM('<div id="app"></div>')
    vi.stubGlobal('window', window)
    for (const name of [
        'document',
        'Element',
        'SVGElement',
        'MathMLElement',
        'HTMLElement',
        'Node',
        'Event',
    ]) {
        vi.stubGlobal(name, window[name as 'document'])
    }
    // otherwise the template stays a function of its own, for the devtools
    vi.stubEnv('NODE_ENV', 'production')
    server = await load(true)
    browser = await load(false)
    // Vue's warnings count too
    vi.unstubAllEnvs()
})

afterAll(async () => {
    vi.unstubAllGlobals()
    if (folder) await rm(folder, { recursive: true })
})

it('gives an adapter the state on a server, after hydration and after a change', async () => {
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    const host = document.querySelector('#app')!
    host.innerHTML = await renderToString(server.createTestApp(adapter))
    const label = host.querySelector('label')!
    const input = host.querySelector('input')!
    const classes = (changed = '') => [
        'b-checkbox',
        'checkbox-button',
        'type:danger',
        'tone:undefined',
        'size:undefined',
        'expanded:false',
        `focused:${changed === 'focused'}`,
        `checked:${changed === 'checked'}`,
    ]
    expect([...label.classList]).toEqual(classes())

    const app = browser.createTestApp(adapter)
    const { $ } = app.mount(host)
    expect(host.querySelector('label')).toBe(label)
    expect([...label.classList]).toEqual(classes())
    expect(input.className).toContain('checkbox-button.input')
    // this is what makes the test worth it
    expect($.subTree.component).toHaveProperty('setupState', {})

    input.click()
    await vi.waitFor(() => expect([...label.classList]).toEqual(classes('checked')))
    input.click()
    input.dispatchEvent(new Event('focus'))
    await vi.waitFor(() => expect([...label.classList]).toEqual(classes('focused')))

    app.unmount()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
})

it('asks the adapter of its own app', async () => {
    const html = (own?: CssAdapterFunction) => renderToString(server.createTestApp(own))
    const [one, none, other] = await Promise.all([html(() => 'one'), html(), html(() => 'other')])
    expect(one).toContain('<label class="b-checkbox one">')
    expect(none).toContain('<label class="b-checkbox button">')
    expect(other).toContain('<label class="b-checkbox other">')
})

it('only reads the values for an adapter', async () => {
    const getValues = vi.fn(() => ({
        type: 'is-danger',
        size: '',
        expanded: false,
        isFocused: false,
        checked: true,
    }))
    const render = (options: BuefyConfigOptions) => {
        const app = createSSRApp({
            setup() {
                const buefyClass = useBuefyClass<CheckboxButtonValues>(getValues)
                return () => h('i', { class: buefyClass('checkbox-button', 'button') })
            },
        })
        setAppOptions(app, options)
        return renderToString(app)
    }
    expect(await render({ cssAdapter: null })).toBe('<i class="button"></i>')
    expect(getValues).not.toHaveBeenCalled()
    expect(await render({ cssAdapter: defineCssAdapter(() => 'own') })).toBe('<i class="own"></i>')
    expect(getValues).toHaveBeenCalledOnce()
})

// Not called: the type check tests it
export const checkTypes = () => {
    const values = { type: 'is-danger', size: '', expanded: false, isFocused: false }
    // @ts-expect-error `checked` is missing
    useBuefyClass<CheckboxButtonValues>(() => values)
    const buefyClass = useBuefyClass<CheckboxButtonValues>(() => ({ ...values, checked: true }))
    buefyClass('checkbox-button.control', 'control')
    // @ts-expect-error a field needs other values
    buefyClass('field')
    // @ts-expect-error so does its body
    buefyClass('field.body')
}
