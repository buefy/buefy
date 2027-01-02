// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { createSSRApp } from 'vue'
import type { Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, * as exported from './index'
import { part, stateClass } from '../test-adapters/parts'
import { templateData, templates } from '../test-browser/templates'

/** These open in `mounted()`, which doesn't run on a server, so they render nothing there. */
const openedOnMount = ['BDialog', 'BSnackbar', 'BToast']

const render = (template: string, options = {}) => {
    const app = createSSRApp({
        // the plugin doesn't register these two
        components: { BSnackbar: exported.BSnackbar, BToast: exported.BToast },
        template,
        data: templateData,
    })
    app.use(Buefy, options)
    return renderToString(app)
}

describe('on a server', () => {
    const logged = vi.fn()

    beforeEach(() => {
        logged.mockClear()
        vi.spyOn(console, 'warn').mockImplementation(logged)
        vi.spyOn(console, 'error').mockImplementation(logged)
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.useRealTimers()
    })

    it('has a template for every exported component', () => {
        const components = Object.keys(exported).filter((name) => /^B[A-Z]/.test(name))
        expect(Object.keys(templates).sort()).toEqual(components.sort())
    })

    it.each(Object.keys(templates))('renders %s', async (name) => {
        expect(typeof window).toBe('undefined')
        const html = await render(templates[name])
        expect(/<[a-z]/.test(html)).toBe(!openedOnMount.includes(name))
        expect(logged.mock.calls).toEqual([])
    })

    it('names the checkboxes of a table without the values of its rows', async () => {
        const table = (attrs: string) =>
            render(`<b-table :data="[{ card: '4111' }]" checkable ${attrs}>
                <b-table-column field="card" label="Card">••</b-table-column>
            </b-table>`)
        const html = await table('')
        expect(html).toContain('aria-label="Select row 1"')
        expect(html).not.toContain('4111')
        // ids of a server would differ from those of the browser, so the names point to nothing
        expect(html).not.toMatch(/aria-labelledby| id=/)
        const named = await table(`:aria-check-row-label="(row) => 'Own ' + row.card"`)
        expect(named).toContain('aria-label="Own 4111"')
    })

    // #4659
    it.each([
        'b-input',
        'b-select',
        'b-numberinput',
        'b-autocomplete',
        'b-taginput',
        'b-datepicker',
        'b-timepicker',
        'b-clockpicker',
        'b-datetimepicker',
        'b-colorpicker',
        'b-upload',
        'b-checkbox',
        'b-checkbox-button',
        'b-radio',
        'b-radio-button',
        'b-switch',
    ])('puts the id on the native element of <%s> with `defaultIdOnInput`', async (name) => {
        const template = `<${name} id="target" class="custom" />`
        const targets = async (options = {}) => {
            const { document } = new JSDOM(await render(template, options)).window
            return Array.from(document.querySelectorAll('#target'), (el) => [
                /^(INPUT|SELECT|BUTTON)$/.test(el.tagName),
                el.classList.contains('custom'),
            ])
        }
        expect(await targets()).toEqual([[false, true]])
        expect(await targets({ defaultIdOnInput: true })).toEqual([[true, false]])
        expect(logged.mock.calls).toEqual([])
    })

    // `inheritAttrs` of the instance has to be right before a server renders (#4659)
    it.each(['BCheckbox', 'BCheckboxButton', 'BRadio', 'BRadioButton', 'BSwitch'] as const)(
        'gives the attributes to a component made from %s',
        async (name) => {
            const base = exported[name] as Component
            const targets = async (own: object, idOnInput = false) => {
                const app = createSSRApp({
                    components: { MyBox: own as Component },
                    template: `<my-box id="target" class="custom" :id-on-input="${idOnInput}" />`,
                })
                app.use(Buefy)
                const { document } = new JSDOM(await renderToString(app)).window
                return Array.from(
                    document.querySelectorAll('#target, .custom'),
                    (el) => `${el.tagName === 'INPUT' ? 'input' : 'root'} ${el.id}`,
                )
            }
            const template = '<label><input /></label>'
            expect(await targets({ extends: base, template })).toEqual(['root target'])
            expect(await targets(base)).toEqual(['root target'])
            expect(await targets(base, true)).toEqual(['root ', 'input target'])
            // a copy, because the test compiles the original in a way that `extends` can't use
            for (const idOnInput of [false, true]) {
                const always = { ...base, inheritAttrs: true }
                expect(await targets(always, idOnInput)).toEqual(['root target'])
                expect(await targets({ ...base, inheritAttrs: false }, idOnInput)).toEqual([])
            }
            expect(logged.mock.calls).toEqual([])
        },
    )

    describe('marks the selected option of BSelect', () => {
        const options = `<option value="a">A</option><option value="b">B</option>`
        const selected = async (template: string, value: unknown) => {
            const app = createSSRApp({ template, data: () => ({ value }) })
            app.use(Buefy)
            const { document } = new JSDOM(await renderToString(app)).window
            expect(logged.mock.calls).toEqual([])
            return Array.from(document.querySelectorAll('[selected]'), (el) => el.textContent)
        }

        it.each([
            ['an option', options, 'b', ['B']],
            ['no option without a match', options, 'x', []],
            ['one in a group', `<optgroup label="G">${options}</optgroup>`, 'b', ['B']],
            [
                'one of v-for',
                `<option v-for="n in 3" :key="n" :value="n">{{ n }}</option>`,
                2,
                ['2'],
            ],
            ['one without a value', `<option>A</option><option> B </option>`, 'B', [' B ']],
            ['an object', `<option :value="{ id: 1 }">A</option>`, { id: 1 }, ['A']],
        ])('%s', async (_name, slot, value, expected) => {
            expect(await selected(`<b-select v-model="value">${slot}</b-select>`, value)).toEqual(
                expected,
            )
        })

        it('several with `multiple`', async () => {
            const template = `<b-select v-model="value" multiple>${options}<option value="c">C</option></b-select>`
            expect(await selected(template, ['a', 'c'])).toEqual(['A', 'C'])
        })

        it('the placeholder without a value', async () => {
            const template = `<b-select v-model="value" placeholder="Choose">${options}</b-select>`
            expect((await selected(template, null)).map((text) => text?.trim())).toEqual(['Choose'])
        })
    })

    it.each([
        [
            'columns',
            `<b-table :data="rows" :columns="[{ field: 'name', label: 'Name', sortable: true }]" default-sort="name" default-sort-direction="desc" />`,
        ],
        [
            '<b-table-column>',
            `<b-table :data="rows" :default-sort="['name', 'desc']"><b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column></b-table>`,
        ],
    ])('sorts BTable by default-sort with %s', async (_, template) => {
        const html = await render(template)
        const { document } = new JSDOM(html).window
        const cells = Array.from(document.querySelectorAll('td'), (td) => td.textContent!.trim())
        expect(cells).toEqual(['Alan', 'Ada'])
        const header = document.querySelector('th')!
        expect(header.getAttribute('aria-sort')).toBe('descending')
        expect(header.className).toContain(stateClass('table.header-cell', 'sorted'))
        expect(header.querySelector(part('table.sort-icon', 'visible'))).toBeTruthy()
        expect(logged.mock.calls).toEqual([])
    })

    it.each([
        ['as text', '', '&lt;b&gt;0&lt;/b&gt;'],
        ['as HTML with renderHtml', ', renderHtml: true', '<b>0</b>'],
    ])('renders HTML in a value of the columns of BTable %s', async (_, option, cell) => {
        const html = await render(
            `<b-table :data="[{ name: '<b>0</b>', id: 0 }]" :columns="[{ field: 'name'${option} }, { field: 'id' }]" />`,
        )
        const cells = html.match(/<td[^>]*>.*?<\/td>/g)!
        expect(cells[0]).toContain(`<span>${cell}</span>`)
        // the browser shows 0 too
        expect(cells[1]).toContain('<span>0</span>')
        expect(logged.mock.calls).toEqual([])
    })

    describe.each(Object.keys(templates))('%s', (name) => {
        it('is the same for each request', async () => {
            vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 0, 15, 12) })
            const html = await render(templates[name])
            // a later request, to notice ids made from the time
            vi.setSystemTime(Date.now() + 1000)
            expect(await render(templates[name])).toBe(html)
        })
    })
})
