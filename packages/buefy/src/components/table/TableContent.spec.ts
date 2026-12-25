import { createSSRApp, h, nextTick, reactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BTable from '@components/table/Table.vue'
import BTableColumn from '@components/table/TableColumn.vue'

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
        expect(cells(host, 'thead tr:first-child .th-wrap')).toEqual(['Id', 'Name'])
        expect(cells(host, 'td[data-label]')).toEqual(['1', 'Ada', '2', 'Alan'])
        expect(cells(host, 'tr.detail')).toEqual(['About Ada'])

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
})
