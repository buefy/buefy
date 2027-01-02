import { createSSRApp, h, nextTick, reactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BTable from '@components/table/Table.vue'
import BTableColumn from '@components/table/TableColumn.vue'
import { part } from '../../../test-adapters/parts'

const components = { BTable, BTableColumn }
const rows = [
    { id: 1, name: 'Ada' },
    { id: 2, name: 'Alan' },
]
const cells = (root: ParentNode, selector = 'td') =>
    Array.from(root.querySelectorAll(selector), (el) => el.textContent!.trim())

describe('BTable with BTableColumn', () => {
    const page = {
        components,
        data: () => ({ rows }),
        template: `
            <b-table :data="rows" paginated :per-page="5" detailed :opened-detailed="[1]" detail-key="id">
                <b-table-column label="Id" field="id" v-slot="{ row }">{{ row.id }}</b-table-column>
                <b-table-column label="Name" field="name" sortable searchable>
                    <template #default="{ row }">{{ row.name }}</template>
                    <template #searchable="{ filters }"><input v-model="filters.name"></template>
                </b-table-column>
                <template #detail="{ row }">About {{ row.name }}</template>
            </b-table>`,
    }

    it('renders the columns on a server, and hydrates them (#3394)', async () => {
        const logged = vi.fn()
        vi.spyOn(console, 'warn').mockImplementation(logged)
        vi.spyOn(console, 'error').mockImplementation(logged)
        const host = document.createElement('div')
        host.innerHTML = await renderToString(createSSRApp(page))
        expect(cells(host, part('table.header-content'))).toEqual(['Id', 'Name'])
        expect(cells(host, 'td[data-label]')).toEqual(['1', 'Ada', '2', 'Alan'])
        expect(cells(host, part('table.detail-row'))).toEqual(['About Ada'])

        const cell = host.querySelector('td[data-label="Name"]')
        const app = createSSRApp(page)
        app.mount(host)
        await nextTick()
        // Vue keeps the elements of the server
        expect(host.querySelector('td[data-label="Name"]')).toBe(cell)
        expect(logged).not.toHaveBeenCalled()
        app.unmount()
        vi.restoreAllMocks()
    })

    it('has its columns right after mounting', () => {
        const wrapper = mount(page)
        expect(cells(wrapper.element, 'td[data-label]')).toEqual(['1', 'Ada', '2', 'Alan'])
    })

    it('updates when columns, slots, or what they use change', async () => {
        const state = reactive({ rows, suffix: '!', showId: false, footer: false, names: ['a'] })
        const wrapper = mount({
            components,
            setup: () => ({ state }),
            template: `
                <b-table :data="state.rows">
                    <b-table-column v-if="state.showId" label="Id" v-slot="{ row }">{{ row.id }}</b-table-column>
                    <b-table-column v-for="name in state.names" :key="name" :label="name" v-slot="{ row }">
                        {{ name + row.name + state.suffix }}
                    </b-table-column>
                    <template v-if="state.footer" #footer>Total{{ state.suffix }}</template>
                </b-table>`,
        })
        const body = () => cells(wrapper.element, 'tbody tr:first-child td')
        expect(body()).toEqual(['aAda!'])
        state.suffix = '?'
        await nextTick()
        expect(body()).toEqual(['aAda?'])
        state.names = ['a', 'b']
        state.footer = true
        await nextTick()
        expect(body()).toEqual(['aAda?', 'bAda?'])
        expect(cells(wrapper.element, 'tfoot')).toEqual(['Total?'])
        state.showId = true
        state.names = ['b']
        state.suffix = '.'
        await nextTick()
        expect(body().sort()).toEqual(['1', 'bAda.'])
        expect(cells(wrapper.element, 'tfoot')).toEqual(['Total.'])
        state.rows = [{ id: 3, name: 'Grace' }]
        state.footer = false
        await nextTick()
        expect(body().sort()).toEqual(['3', 'bGrace.'])
        expect(wrapper.find('tfoot').exists()).toBe(false)
    })

    it('updates the slots of a render function', async () => {
        const state = reactive({ text: 'one' })
        const wrapper = mount({
            render() {
                const text = state.text // read outside of the slot, so only this component notices
                return h(
                    BTable,
                    { data: rows },
                    {
                        default: () => h(BTableColumn, { label: 'Text' }, { default: () => text }),
                        footer: () => text,
                    },
                )
            },
        })
        expect(cells(wrapper.element, 'tfoot')).toEqual(['one'])
        state.text = 'two'
        await nextTick()
        expect(cells(wrapper.element, 'tfoot')).toEqual(['two'])
        expect(cells(wrapper.element, 'td[data-label]')).toEqual(['two', 'two'])
    })

    describe('updates when only the content of a column changes', () => {
        const first = { name: 'id', format: (row: { id: number }) => `#${row.id}` }
        const second = { name: 'name', format: (row: { id: number }) => `no. ${row.id}` }

        it.each([
            [
                'the function that formats a cell',
                `<b-table-column v-for="(c, i) in columns" :key="i" label="x" v-slot="{ row }">{{ c.format(row) }}</b-table-column>`,
                ['#1', '#2'],
                ['no. 1', 'no. 2'],
            ],
            [
                'the field in a cell',
                `<b-table-column v-for="(c, i) in columns" :key="i" v-slot="{ row }">{{ row[c.name] }}</b-table-column>`,
                ['1', '2'],
                ['Ada', 'Alan'],
            ],
            [
                'another slot',
                `<b-table-column label="x">
                    <template v-if="columns[0].name === 'id'" #default="{ row }">{{ row.id }}</template>
                    <template v-else #default="{ row }">{{ row.name }}</template>
                </b-table-column>`,
                ['1', '2'],
                ['Ada', 'Alan'],
            ],
            [
                'a slot that is removed',
                `<b-table-column label="x">
                    <template v-if="columns[0].name === 'id'" #default="{ row }">{{ row.id }}</template>
                </b-table-column>`,
                ['1', '2'],
                ['', ''],
            ],
        ])('%s', async (_name, column, before, after) => {
            const state = reactive({ columns: [first] })
            const wrapper = mount({
                components,
                setup: () => ({ state, rows }),
                computed: { columns: () => state.columns },
                template: `<b-table :data="rows">${column}</b-table>`,
            })
            const body = () => cells(wrapper.element, 'tbody tr')
            expect(body()).toEqual(before)
            state.columns = [second]
            await nextTick()
            await nextTick()
            expect(body()).toEqual(after)
        })

        it('a header', async () => {
            const state = reactive({ columns: [first] })
            const wrapper = mount({
                components,
                setup: () => ({ state, rows }),
                template: `<b-table :data="rows">
                    <b-table-column v-for="(c, i) in state.columns" :key="i">
                        <template #header>{{ c.name }}</template>
                    </b-table-column>
                </b-table>`,
            })
            expect(cells(wrapper.element, 'th')).toEqual(['id'])
            state.columns = [second]
            await nextTick()
            expect(cells(wrapper.element, 'th')).toEqual(['name'])
        })

        it('data that is not reactive, with $forceUpdate()', async () => {
            const plain = { text: 'a' }
            const wrapper = mount({
                components,
                setup: () => ({ text: () => plain.text, rows }),
                template: `<b-table ref="table" :data="rows">
                    <b-table-column label="x">{{ text() }}</b-table-column>
                </b-table>`,
            })
            plain.text = 'b'
            wrapper.findComponent(BTable).vm.$forceUpdate()
            await nextTick()
            expect(cells(wrapper.element, 'tbody tr')).toEqual(['b', 'b'])
        })
    })
})
