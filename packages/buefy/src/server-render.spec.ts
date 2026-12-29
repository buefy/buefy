// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, * as exported from './index'
import { templateData, templates } from '../test-browser/templates'

/** These open in `mounted()`, which doesn't run on a server, so they render nothing there. */
const openedOnMount = ['BDialog', 'BSnackbar', 'BToast']

const render = (template: string) => {
    const app = createSSRApp({
        // the plugin doesn't register these two
        components: { BSnackbar: exported.BSnackbar, BToast: exported.BToast },
        template,
        data: templateData,
    })
    app.use(Buefy)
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
        expect(header.className).toContain('is-current-sort')
        expect(header.querySelector('.sort-icon')!.className).not.toContain('is-invisible')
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
