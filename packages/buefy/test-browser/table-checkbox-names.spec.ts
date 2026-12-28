import { markRaw, nextTick, reactive } from 'vue'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { commands, page } from 'vitest/browser'

import { createTestApp } from './app'
import { mount } from './mount'

const names = (host: ParentNode = document) =>
    Array.from(host.querySelectorAll('tbody input[type="checkbox"]'), (input) =>
        input.getAttribute('aria-label'),
    )
const table = (cell: string, attrs = '') => `<b-table :data="rows" checkable ${attrs}>
    <b-table-column field="card" label="Card" v-slot="{ row }">${cell}</b-table-column>
    <b-table-column field="name" label="Name" v-slot="{ row }">{{ row.name }}</b-table-column>
</b-table>`
const rows = () => [{ card: '4111', name: 'Ada' }]

// jsdom knows neither the stylesheet nor how elements are displayed
describe('the checkbox of a row is named by what the row shows', () => {
    it.each([
        ['a masked value', `•• 11<span class="is-hidden">{{ row.card }}</span>`, '•• 11'],
        ['a hidden parent', `<b class="is-hidden"><i>{{ row.card }}</i></b>`, 'Ada'],
        ['an invisible value', `<b class="is-invisible">{{ row.card }}</b>`, 'Ada'],
        ['a closed part', `<details><summary>Card</summary>{{ row.card }}</details>`, 'Card'],
        ['text for screen readers', `<b class="is-sr-only">Card 1</b>`, 'Card 1'],
        ['several lines', `<div>Ada</div><b>Love</b>lace<br />1815`, 'Ada Lovelace 1815'],
        ['a tag', `<b-tag>Active</b-tag>`, 'Active'],
        ['a link', `<b-icon icon="card" /><a href="#">Card 1</a>`, 'Card 1'],
        ['a button', `<b-button>Edit</b-button>`, 'Ada'],
    ])('with %s', async (_, cell, expected) => {
        mount(table(cell), { rows: rows() })
        const name = `Select row ${expected}`
        expect(names()).toEqual([name])
        await expect.element(page.getByRole('checkbox', { name, exact: true })).toBeInTheDocument()
    })

    it('without a hidden column', () => {
        mount(`<b-table :data="rows" checkable :columns="columns" />`, {
            rows: rows(),
            columns: [
                { field: 'card', tdAttrs: () => ({ class: 'is-hidden' }) },
                { field: 'name' },
            ],
        })
        expect(names()).toEqual(['Select row Ada'])
    })

    it('in a table that is hidden at first', () => {
        mount(`<div class="is-hidden">${table('{{ row.card }}')}</div>`, { rows: rows() })
        expect(names()).toEqual(['Select row 4111'])
    })
})

it('never has hidden text while <KeepAlive> has the table off the page', async () => {
    const shared = reactive({ rows: [{ card: '4111', shown: '11' }] })
    const cell = '•• {{ row.shown }}<span class="is-hidden">{{ row.card }}</span>'
    const Page = markRaw({
        setup: () => shared,
        template: `<div class="kept">${table(cell)}</div>`,
    })
    const state = mount(`<keep-alive><component :is="Page" v-if="isShown" /></keep-alive>`, {
        Page,
        isShown: true,
    })
    const host = document.querySelector('.kept')!
    expect(names()).toEqual(['Select row •• 11'])
    state.isShown = false
    await nextTick()
    shared.rows[0].shown = '22'
    await nextTick()
    expect(host.isConnected).toBe(false)
    expect(host.textContent).toContain('•• 22')
    expect(names(host)).toEqual(['Select row 1'])
    state.isShown = true
    await nextTick()
    expect(names()).toEqual(['Select row •• 22'])
})

describe('on a server', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    it.each(['••', '{{ row.id }}'])('has the place first, and then the text: %s', async (cell) => {
        const template = table(cell)
        const host = document.createElement('div')
        host.innerHTML = await commands.renderOnServer(template)
        document.body.append(host)
        expect(names(host).slice(0, 2)).toEqual(['Select row 1', 'Select row 2'])

        const problems: string[] = []
        const app = createTestApp(template)
        app.config.warnHandler = (message) => {
            problems.push(message)
        }
        vi.spyOn(console, 'error').mockImplementation((message) => {
            problems.push(String(message))
        })
        onTestFinished(() => {
            app.unmount()
            host.remove()
        })
        app.mount(host)
        await new Promise((resolve) => setTimeout(resolve))
        expect(problems).toEqual([])
        expect(names(host)[1]).toBe(cell === '••' ? 'Select row ••' : 'Select row 2')
    })
})
