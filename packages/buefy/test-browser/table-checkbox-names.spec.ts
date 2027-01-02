// `expectNames()` is how these tests check a name
/* eslint vitest/expect-expect: ["error", { "assertFunctionNames": ["expect", "expectNames"] }] */
import { createApp, defineComponent, h, markRaw, nextTick, reactive, ref } from 'vue'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { commands, page } from 'vitest/browser'

import Buefy from '../src'
import { createTestApp } from './app'
import { part } from '../test-adapters/parts'
import { mount } from './mount'

const checkboxes = (host: ParentNode = document) =>
    Array.from(host.querySelectorAll(`tbody ${part('table.checkbox-cell')} input`))
const table = (cell: string, attrs = '') => `<b-table :data="rows" checkable ${attrs}>
    <b-table-column field="card" label="Card" v-slot="{ row }">${cell}</b-table-column>
    <b-table-column field="name" label="Name" v-slot="{ row }">{{ row.name }}</b-table-column>
</b-table>`
const rows = () => [{ card: '4111', name: 'Ada' }]

/**
 * Expects the checkboxes of the rows to have these names, and no others.
 *
 * @remarks
 * Asks the browser where it can. Nothing copies the text of a cell to the checkbox, so the names
 * are only in the accessibility tree.
 */
const expectNames = async (names: string[], inputs = checkboxes()) => {
    expect(inputs).toHaveLength(names.length)
    for (const [i, name] of names.entries()) {
        await expect
            .element(page.getByRole('checkbox', { name, exact: true }).first())
            .toBeInTheDocument()
        inputs[i].setAttribute('data-name', String(i))
        const inChromium = await commands.accessibleName(`[data-name="${i}"]`)
        if (inChromium !== null) expect(inChromium).toBe(name)
    }
}

describe('the checkbox of a row is named by what its first cell shows', () => {
    it.each([
        ['a value', `{{ row.card }}`, '4111'],
        ['a masked value', `•• 11<span class="is-hidden">{{ row.card }}</span>`, '•• 11'],
        ['a hidden parent', `<b class="is-hidden"><i>{{ row.card }}</i></b> x`, 'x'],
        ['an invisible value', `<b class="is-invisible">{{ row.card }}</b> x`, 'x'],
        ['a value in v-show', `•• 11<span v-show="false">{{ row.card }}</span>`, '•• 11'],
        ['a value with the attribute hidden', `•• 11<b hidden>{{ row.card }}</b>`, '•• 11'],
        ['a value with aria-hidden', `•• 11<b aria-hidden="true">{{ row.card }}</b>`, '•• 11'],
        [
            'a closed collapse',
            `•• 11<b-collapse :model-value="false">{{ row.card }}</b-collapse>`,
            '•• 11',
        ],
        ['a tooltip', `<b-tooltip :label="row.card">•• 11</b-tooltip>`, '•• 11'],
        ['text for screen readers', `<b class="is-sr-only">Card 1</b>`, 'Card 1'],
        ['several lines', `<div>Ada</div><b>Love</b>lace<br />1815`, 'Ada Lovelace 1815'],
        ['a tag', `<b-tag>Active</b-tag>`, 'Active'],
        ['an icon and a link', `<b-icon icon="card" /><a href="#">Card 1</a>`, 'Card 1'],
        ['a picture', `<img alt="Portrait of Ada" src="data:," />`, 'Portrait of Ada'],
    ])('with %s', async (_, cell, shown) => {
        mount(table(cell), { rows: rows() })
        // for a browser that finds none of the ids
        expect(checkboxes()[0].getAttribute('aria-label')).toBe('Select row')
        await expectNames([`Select row ${shown}`])
    })

    // Chromium has dots for the characters, and Firefox nothing. `getByRole()` would find the
    // value, because it works out names by itself, so only Chromium can be asked here.
    it('without the value of a password', async () => {
        mount(table(`<input type="password" :value="row.card" />`), { rows: rows() })
        checkboxes()[0].setAttribute('data-name', '0')
        const name = await commands.accessibleName('[data-name="0"]')
        expect(name ?? 'Select row').toMatch(/^Select row/)
        expect(name ?? '').not.toContain('4111')
    })

    // people hear what the buttons and fields of the cell are called, as they do in the cell
    it.each([
        ['a button', `{{ row.name }} <b-button>Edit</b-button>`, 'Ada Edit'],
        ['a field', `<b-input v-model="row.name" aria-label="Name" />`, 'Ada'],
        ['a switch', `<b-switch>Active</b-switch>`, 'Active'],
    ])('with %s', async (_, cell, shown) => {
        mount(table(cell), { rows: rows() })
        await expectNames([`Select row ${shown}`])
    })

    it('without the columns that are not visible', async () => {
        mount(`<b-table :data="rows" checkable :columns="columns" />`, {
            rows: rows(),
            columns: [{ field: 'card', visible: false }, { field: 'name' }],
        })
        await expectNames(['Select row Ada'])
    })

    // in a hidden cell, the browser would also read what is hidden in it
    it('with the next column if a class can hide the first one', async () => {
        onTestFinished(() => page.viewport(1200, 800))
        await page.viewport(400, 800)
        mount(
            `<b-table :data="rows" checkable>
                <b-table-column field="card" cell-class="is-hidden-mobile" v-slot="{ row }">
                    •• 11<b class="is-hidden">{{ row.card }}</b>
                </b-table-column>
                <b-table-column field="name" v-slot="{ row }">{{ row.name }}</b-table-column>
            </b-table>`,
            { rows: rows() },
        )
        await expectNames(['Select row Ada'])
    })

    it('with ids that a second copy of Buefy does not use', () => {
        mount(table('{{ row.card }}'), { rows: rows() })
        const getId = (i: number) => checkboxes()[i].getAttribute('aria-labelledby')!
        const count = +/^b-table-(\d+)-/.exec(getId(0))![1]
        const other = document.createElement('p')
        other.id = `b-table-${count + 1}-before`
        document.body.append(other)
        onTestFinished(() => other.remove())
        mount(table('{{ row.card }}'), { rows: rows() })
        expect(getId(1)).toMatch(new RegExp(`^b-table-${count + 2}-`))
    })

    // what `aria-labelledby` means: an element that it points to is read, hidden or not
    it('with a first cell that the app hides as a whole', async () => {
        mount(`<b-table :data="rows" checkable :columns="columns" />`, {
            rows: rows(),
            columns: [
                { field: 'card', tdAttrs: () => ({ class: 'is-hidden' }) },
                { field: 'name' },
            ],
        })
        await expectNames(['Select row 4111'])
    })

    it.each([
        ['an icon', '<b-icon icon="account" />'],
        ['nothing', '<template v-if="false" />'],
    ])('only by the text of Buefy if the first cell has %s', async (_, cell) => {
        mount(table(cell), { rows: rows() })
        await expectNames(['Select row'])
    })

    it.each([
        ['', 'Select row Ada'],
        ['checkbox-position="right"', 'Select row Ada'],
        ['detailed', 'Select row Ada'],
        ['sticky-checkbox sticky-header', 'Select row Ada'],
        // the labels of the columns are part of each cell there
        ['card-layout', 'Select row Card Ada'],
    ])('in a table with %s', async (attrs, name) => {
        mount(table('{{ row.name }}', attrs), { rows: rows() })
        await expectNames([name])
    })

    it('with the name of the app instead', async () => {
        const state = mount(table('{{ row.card }}', ':aria-check-row-label="label"'), {
            rows: [...rows(), { card: '4222', name: 'Alan' }],
            label: (row: { name: string }) => (row.name === 'Ada' ? `Own ${row.name}` : ''),
        })
        await expectNames(['Own Ada', 'Select row 4222'])
        state.rows.reverse()
        await nextTick()
        await expectNames(['Select row 4222', 'Own Ada'])
    })

    it('in a table that is hidden at first', async () => {
        const state = mount(`<div v-show="isShown">${table('{{ row.card }}')}</div>`, {
            rows: rows(),
            isShown: false,
        })
        state.isShown = true
        await nextTick()
        await expectNames(['Select row 4111'])
    })

    it('on every page, and in the order of the rows', async () => {
        const state = mount(table('{{ row.name }}', 'paginated :per-page="2"'), {
            rows: ['Ada', 'Alan', 'Grace'].map((name) => ({ name })),
        })
        await expectNames(['Select row Ada', 'Select row Alan'])
        const labelledby = checkboxes().map((input) => input.getAttribute('aria-labelledby'))
        state.rows = ['Tim', 'Grace', 'Ada'].map((name) => ({ name }))
        await nextTick()
        await expectNames(['Select row Tim', 'Select row Grace'])
        expect(checkboxes().map((input) => input.getAttribute('aria-labelledby'))).toEqual(
            labelledby,
        )
        await page.getByRole('button', { name: 'Next page' }).click()
        await expectNames(['Select row Ada'])
    })
})

describe('the name follows what the cell shows, without the row rendering again', () => {
    const cell = '•• 11<span class="card" v-show="isShown">{{ row.card }}</span>'

    it('when v-show hides a value', async () => {
        const state = mount(table(cell), { rows: rows(), isShown: true })
        await expectNames(['Select row •• 114111'])
        state.isShown = false
        await nextTick()
        await expectNames(['Select row •• 11'])
    })

    it('when a collapse closes', async () => {
        const collapse = `•• 11<b-collapse :model-value="isShown">{{ row.card }}</b-collapse>`
        const state = mount(table(collapse), { rows: rows(), isShown: true })
        await expectNames(['Select row •• 11 4111'])
        state.isShown = false
        await expectNames(['Select row •• 11'])
    })

    it('when a tooltip closes', async () => {
        const tooltip = `<b-tooltip :label="row.card" :active="isShown" always>•• 11</b-tooltip>`
        const state = mount(table(tooltip), { rows: rows(), isShown: true })
        await expect.element(page.getByText('4111')).toBeVisible()
        state.isShown = false
        await expectNames(['Select row •• 11'])
    })

    it('when a transition has taken a value away', async () => {
        const leaving = `•• 11<transition name="fade"><b v-if="isShown">{{ row.card }}</b></transition>`
        const state = mount(table(leaving), { rows: rows(), isShown: true })
        await expectNames(['Select row •• 114111'])
        state.isShown = false
        await expectNames(['Select row •• 11'])
    })

    it('when a style of the app hides a value', async () => {
        mount(table('•• 11<span class="card">{{ row.card }}</span>'), { rows: rows() })
        await expectNames(['Select row •• 114111'])
        document.querySelector('.card')!.classList.add('is-hidden')
        await expectNames(['Select row •• 11'])
    })

    it('when a component in the cell changes by itself', async () => {
        const Reveal = markRaw(
            defineComponent({
                props: { value: String },
                setup(props) {
                    const isShown = ref(false)
                    const toggle = () => (isShown.value = !isShown.value)
                    return () =>
                        h('span', { class: 'reveal', onClick: toggle }, [
                            isShown.value ? props.value : '••••',
                        ])
                },
            }),
        )
        mount(table('<component :is="Reveal" :value="row.card" />'), { rows: rows(), Reveal })
        await expectNames(['Select row ••••'])
        document.querySelector<HTMLElement>('.reveal')!.click()
        await expectNames(['Select row 4111'])
        document.querySelector<HTMLElement>('.reveal')!.click()
        await expectNames(['Select row ••••'])
    })

    it('when a text arrives later', async () => {
        const text = ref('')
        const Later = markRaw(defineComponent({ setup: () => () => h('span', text.value) }))
        mount(table('<component :is="Later" />'), { rows: rows(), Later })
        await expectNames(['Select row'])
        text.value = 'Ada Lovelace'
        await expectNames(['Select row Ada Lovelace'])
    })
})

it('has the names again when <KeepAlive> puts the table back on the page', async () => {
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
    await expectNames(['Select row •• 11'])
    state.isShown = false
    await nextTick()
    shared.rows[0].shown = '22'
    await nextTick()
    expect(checkboxes()).toHaveLength(0)
    state.isShown = true
    await nextTick()
    await expectNames(['Select row •• 22'])
})

it.each([
    ['Zeile {row} auswählen', 'Zeile Ada auswählen'],
    ['{row} auswählen', 'Ada auswählen'],
    ['Auswählen', 'Auswählen Ada'],
    ['{row}', 'Ada'],
])('has the text of the app around what the cell shows: %s', async (checkRow, name) => {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp({ template: table('{{ row.name }}'), setup: () => ({ rows: rows() }) })
    app.use(Buefy, { texts: { table: { checkRow } } })
    onTestFinished(() => {
        app.unmount()
        host.remove()
    })
    app.mount(host)
    await expectNames([name])
})

describe('on a server', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    it.each([
        ['••', ''],
        ['{{ row.name }}', ''],
        ['{{ row.name }}', `:aria-check-row-label="(row) => 'Own ' + row.name"`],
    ])('has the place of the row, and in the browser what it shows: %s %s', async (cell, attrs) => {
        const template = table(cell, attrs)
        const host = document.createElement('div')
        const html = await commands.renderOnServer(template)
        host.innerHTML = html
        document.body.append(host)
        expect(html).not.toContain('aria-labelledby')
        expect(html).not.toMatch(/<(td|span)[^>]* id=/)
        const [first, second] = checkboxes(host)
        const ownName = (row: string) => (attrs ? `Own ${row}` : undefined)
        expect(first.getAttribute('aria-label')).toBe(ownName('Ada') ?? 'Select row 1')
        expect(second.getAttribute('aria-label')).toBe(ownName('Alan') ?? 'Select row 2')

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
        // the same checkboxes, with the names of the server until the browser has ids
        expect(checkboxes(host)[0]).toBe(first)
        expect(first.getAttribute('aria-label')).toBe(ownName('Ada') ?? 'Select row 1')
        await nextTick()
        expect(problems).toEqual([])
        const shown = cell === '••' ? '••' : null
        const names = ['Ada', 'Alan'].map((name) => ownName(name) ?? `Select row ${shown ?? name}`)
        await expectNames(names, checkboxes(host).slice(0, 2))
    })
})
