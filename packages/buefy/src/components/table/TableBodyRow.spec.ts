import {
    createSSRApp,
    defineComponent,
    h,
    markRaw,
    nextTick,
    reactive,
    shallowRef,
    triggerRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTable from '@components/table/Table.vue'
import BTableColumn from '@components/table/TableColumn.vue'
import { part, stateClass } from '../../../test-adapters/parts'

const components = { BTable, BTableColumn }
const createRows = () => [
    { id: 1, name: 'Ada', born: { year: 1815 } },
    { id: 2, name: 'Alan', born: { year: 1912 } },
    { id: 3, name: 'Grace', born: { year: 1906 } },
]
type Row = ReturnType<typeof createRows>[number]

const cells = (wrapper: VueWrapper) =>
    wrapper.findAll('td[data-label]').map((cell) => cell.text().trim())
const rowAt = (wrapper: VueWrapper, index: number) => wrapper.findAll('tbody tr')[index]
/** All classes without the marks of the test adapter, which have a colon. */
const withoutMarks = (classes: string[]) => classes.filter((name) => !name.includes(':'))

describe('rows of BTable (#4760)', () => {
    // the ids of the rows whose cells render
    let rendered: number[] = []
    const nameOf = (row: Row) => {
        rendered.push(row.id)
        return row.name
    }

    beforeEach(() => {
        rendered = []
    })

    describe.each([
        [
            'a column',
            `<b-table-column label="Name" v-slot="{ row }">{{ nameOf(row) }}</b-table-column>`,
        ],
        [
            'columns made with v-for',
            `<b-table-column v-for="label in ['Name']" :key="label" :label="label" v-slot="{ row }">
                {{ label && nameOf(row) }}
            </b-table-column>`,
        ],
    ])('with %s', (_name, column) => {
        const mountTable = (attrs = '') =>
            mount({
                components,
                data: () => ({
                    rows: createRows(),
                    selected: undefined as Row | undefined,
                    checked: [] as Row[],
                    opened: [] as number[],
                    isLoading: false,
                }),
                methods: { nameOf },
                template: `
                    <b-table
                        :data="rows"
                        v-model:selected="selected"
                        v-model:checked-rows="checked"
                        v-model:opened-detailed="opened"
                        checkable
                        detailed
                        detail-key="id"
                        :loading="isLoading"
                        ${attrs}>
                        ${column}
                        <template #detail="{ row }">{{ row.born.year }}</template>
                    </b-table>`,
            })

        it('renders only the rows that are selected or not anymore', async () => {
            const wrapper = mountTable()
            rendered = []
            await rowAt(wrapper, 0).trigger('click')
            expect(rendered).toEqual([1])
            expect(rowAt(wrapper, 0).classes()).toContain(stateClass('table.row', 'selected'))
            rendered = []
            await rowAt(wrapper, 2).trigger('click')
            expect(rendered).toEqual([1, 3])
            expect(wrapper.findAll(part('table.row', 'selected'))).toHaveLength(1)
        })

        it('renders only the row that is checked', async () => {
            const wrapper = mountTable()
            rendered = []
            await rowAt(wrapper, 1).find(part('checkbox')).trigger('click')
            expect(rendered).toEqual([2])
            expect(rowAt(wrapper, 1).classes()).toContain(stateClass('table.row', 'checked'))
            rendered = []
            await wrapper.find('thead input').setValue(true)
            expect(rendered).toEqual([1, 3])
            expect(wrapper.findAll(part('table.row', 'checked'))).toHaveLength(3)
        })

        it('renders only the row whose details open', async () => {
            const wrapper = mountTable()
            rendered = []
            await rowAt(wrapper, 1)
                .find(`${part('table.toggle-cell')} a`)
                .trigger('click')
            expect(rendered).toEqual([2])
            expect(wrapper.find(part('table.detail-row')).text()).toBe('1912')
        })

        it('renders only the row whose details open with a new array', async () => {
            const wrapper = mountTable()
            rendered = []
            await wrapper.setData({ opened: [3] })
            expect(rendered).toEqual([3])
        })

        it('renders no row while the table is loading', async () => {
            const wrapper = mountTable()
            rendered = []
            await wrapper.setData({ isLoading: true })
            expect(wrapper.find(part('loading')).exists()).toBe(true)
            expect(rendered).toEqual([])
        })

        it('renders one row with new functions for each row', async () => {
            const wrapper = mountTable(`
                :row-class="(row) => ({ first: row.id === 1 })"
                :is-row-checkable="(row) => row.id !== 3"
                :is-row-selectable="(row) => row.id !== 3"
                :custom-is-checked="(a, b) => a.id === b.id"
                :has-detailed-visible="(row) => row.id !== 3"
                :aria-check-row-label="(row) => row.name"`)
            rendered = []
            await rowAt(wrapper, 0).trigger('click')
            expect(rendered).toEqual([1])
            const selected = stateClass('table.row', 'selected')
            expect(rowAt(wrapper, 0).classes()).toContain(selected)
            expect(withoutMarks(rowAt(wrapper, 0).classes())).toEqual(
                withoutMarks(['first', selected]),
            )
        })

        it('renders only the row that the app changes in place', async () => {
            const wrapper = mountTable(`:row-class="(row) => row.name"`)
            rendered = []
            const [, row] = wrapper.vm.rows as Row[]
            row.name = 'Alan T.'
            await nextTick()
            expect(rendered.every((id) => id === 2)).toBe(true)
            expect(cells(wrapper)).toEqual(['Ada', 'Alan T.', 'Grace'])
            expect(withoutMarks(rowAt(wrapper, 1).classes())).toEqual(['Alan', 'T.'])
        })
    })

    it('follows changes in place to rows, selected and columns', async () => {
        const rows = reactive(createRows())
        const columns = reactive<{ label: string; field: string; visible?: boolean }[]>([
            { label: 'Id', field: 'id' },
            { label: 'Year', field: 'born.year' },
        ])
        const selected = reactive({ id: 1 })
        const checkedRows = reactive([rows[0]])
        const wrapper = mount({
            components,
            setup: () => ({ rows, columns, selected, checkedRows }),
            template: `<b-table
                :data="rows"
                :columns="columns"
                :selected="selected"
                :checked-rows="checkedRows"
                checkable
                custom-row-key="id" />`,
        })
        const selectedIds = () =>
            wrapper
                .findAll(part('table.row', 'selected'))
                .map((row) => row.find('[data-label]').text())
        expect(cells(wrapper)).toEqual(['1', '1815', '2', '1912', '3', '1906'])
        expect(selectedIds()).toEqual(['1'])

        rows[0].born.year = 1816
        selected.id = 3
        await nextTick()
        expect(cells(wrapper)).toEqual(['1', '1816', '2', '1912', '3', '1906'])
        expect(selectedIds()).toEqual(['3'])

        rows.push({ id: 4, name: 'Joan', born: { year: 1917 } })
        rows.splice(0, 1)
        await nextTick()
        expect(cells(wrapper)).toEqual(['2', '1912', '3', '1906', '4', '1917'])
        rows[1] = { id: 5, name: 'Mary', born: { year: 1940 } }
        await nextTick()
        expect(cells(wrapper)).toEqual(['2', '1912', '5', '1940', '4', '1917'])

        columns[0].visible = false
        columns.push({ label: 'Name', field: 'name' })
        await nextTick()
        expect(cells(wrapper)).toEqual(['1912', 'Alan', '1940', 'Mary', '1917', 'Joan'])
        columns[1].field = 'id'
        columns[1].label = 'Number'
        await nextTick()
        expect(cells(wrapper)).toEqual(['2', 'Alan', '5', 'Mary', '4', 'Joan'])
        expect(wrapper.find('td[data-label="Number"]').exists()).toBe(true)
    })

    it('follows state of the app in slots, attributes and classes', async () => {
        const wrapper = mount({
            components,
            data: () => ({ rows: createRows(), unit: '!', active: 1, label: 'Name' }),
            template: `
                <b-table :data="rows" detailed detail-key="id" :opened-detailed="[1]"
                    :row-class="(row) => row.id === active && 'is-active'">
                    <b-table-column
                        :label="label"
                        :td-attrs="(row) => ({ title: row.name + unit })"
                        v-slot="{ row }">{{ row.name + unit }}</b-table-column>
                    <template #detail="{ row }">{{ row.id + unit }}</template>
                </b-table>`,
        })
        await wrapper.setData({ unit: '?', active: 3, label: 'First name' })
        expect(cells(wrapper)).toEqual(['Ada?', 'Alan?', 'Grace?'])
        expect(wrapper.find(part('table.detail-row')).text()).toBe('1?')
        expect(wrapper.find('.is-active').text()).toBe('Grace?')
        expect(wrapper.find('td[title="Alan?"]').attributes('data-label')).toBe('First name')
    })

    it('follows new slots that arrive together with another selected row', async () => {
        const rows = createRows()
        const state = reactive({ text: 'one', selected: rows[0] })
        const wrapper = mount({
            render() {
                const { text, selected } = state
                return h(
                    BTable,
                    { data: rows, selected, detailed: true, detailKey: 'id', openedDetailed: [2] },
                    {
                        default: () => h(BTableColumn, { label: 'x' }, { default: () => text }),
                        detail: () => text,
                    },
                )
            },
        })
        state.text = 'two'
        state.selected = rows[1]
        await nextTick()
        expect(cells(wrapper)).toEqual(['two', 'two', 'two'])
        expect(wrapper.find(part('table.detail-row')).text()).toBe('two')
    })

    it('follows a column in a component of the app', async () => {
        const state = reactive({ format: (row: Row) => row.name })
        const NameColumn = defineComponent({
            components,
            setup: () => ({ state }),
            render() {
                const { format } = state
                return h(
                    BTableColumn,
                    { label: 'x' },
                    { default: ({ row }: { row: Row }) => format(row) },
                )
            },
        })
        const wrapper = mount({
            components: { ...components, NameColumn },
            data: () => ({ rows: createRows() }),
            template: `<b-table :data="rows"><name-column /></b-table>`,
        })
        state.format = (row) => `${row.id}`
        await nextTick()
        expect(cells(wrapper)).toEqual(['1', '2', '3'])
    })

    describe.each([
        ['without rows', []],
        ['with rows', createRows()],
    ])('headers of a table %s', (_name, rows) => {
        const headers = (wrapper: VueWrapper) =>
            wrapper.findAll('thead th').map((header) => header.text().trim())

        it('follow the slots of new columns', async () => {
            const wrapper = mount({
                components,
                data: () => ({ rows, columns: [{ title: 'A' }] }),
                template: `<b-table :data="rows">
                    <b-table-column v-for="(c, i) in columns" :key="i" field="name" searchable>
                        <template #header>{{ c.title }}</template>
                        <template #subheading>sub {{ c.title }}</template>
                        <template #searchable>search {{ c.title }}</template>
                        <template #default="{ row }">{{ row.id }}</template>
                    </b-table-column>
                </b-table>`,
            })
            expect(headers(wrapper)).toEqual(['A', 'sub A', 'search A'])
            await wrapper.setData({ columns: [{ title: 'B' }] })
            expect(headers(wrapper)).toEqual(['B', 'sub B', 'search B'])
        })

        it('follow a slot that comes and goes', async () => {
            const wrapper = mount({
                components,
                data: () => ({ rows, hasSlot: false }),
                template: `<b-table :data="rows">
                    <b-table-column label="Label">
                        <template v-if="hasSlot" #header>Slot</template>
                    </b-table-column>
                </b-table>`,
            })
            expect(headers(wrapper)).toEqual(['Label'])
            await wrapper.setData({ hasSlot: true })
            expect(headers(wrapper)).toEqual(['Slot'])
            await wrapper.setData({ hasSlot: false })
            expect(headers(wrapper)).toEqual(['Label'])
        })
    })

    it('renders the default slot without nodes around it', async () => {
        const page = {
            components,
            template: `<b-table><b-table-column label="x" /></b-table>`,
        }
        const html = await renderToString(createSSRApp(page))
        // one fragment with the comment of the column
        expect(html).toMatch(/^<div class="[^"]*b-table[^"]*"[^>]*><!--\[--><!----><!--\]-->/)
    })

    it('leaves `getRowClass()` to apps that extend the table', () => {
        const getRowClass = vi.fn()
        const wrapper = mount({
            components: { ...components, Extended: { extends: BTable, methods: { getRowClass } } },
            setup: () => ({ rows: createRows() }),
            template: `<extended :data="rows" :row-class="(row) => row.name" />`,
        })
        expect(withoutMarks(rowAt(wrapper, 0).classes())).toEqual(['Ada'])
        expect(getRowClass).not.toHaveBeenCalled()
    })

    describe('data that is not reactive', () => {
        const page = (rows: Row[]) => {
            const data = shallowRef(rows)
            const wrapper = mount({
                components,
                setup: () => ({ data }),
                template: `<b-table ref="table" :data="data" custom-row-key="id">
                    <b-table-column label="x" v-slot="{ row }">{{ row.name }}</b-table-column>
                </b-table>`,
            })
            return { data, wrapper }
        }

        it('shows changed rows in a new array', async () => {
            const rows = createRows()
            const { data, wrapper } = page(rows)
            rows[1].name = 'Turing'
            data.value = [...rows]
            await nextTick()
            expect(cells(wrapper)).toEqual(['Ada', 'Turing', 'Grace'])
        })

        it('shows changed rows after sorting, also those that stay in place', async () => {
            const rows = createRows()
            const wrapper = mount(BTable, {
                props: {
                    data: rows,
                    columns: [
                        { label: 'Id', field: 'id', sortable: true },
                        { label: 'Name', field: 'name' },
                    ],
                    customRowKey: 'id',
                },
            })
            rows[1].name = 'Turing'
            await wrapper.find('th').trigger('click')
            expect(cells(wrapper)).toEqual(['1', 'Ada', '2', 'Turing', '3', 'Grace'])
        })

        it.each([
            `:row-class="(row) => 'row' + row.id"`,
            `checkable :is-row-checkable="(row) => row.id !== 3"`,
            `:is-row-selectable="(row) => row.id !== 3"`,
        ])('shows changed rows after triggerRef() or $forceUpdate() with %s', async (attrs) => {
            const rows = shallowRef(createRows())
            const wrapper = mount({
                components,
                setup: () => ({ rows }),
                template: `<b-table :data="rows" ${attrs}>
                    <b-table-column label="x" v-slot="{ row }">{{ row.name }}</b-table-column>
                </b-table>`,
            })
            rows.value[1].name = 'Turing'
            triggerRef(rows)
            await nextTick()
            expect(cells(wrapper)).toEqual(['Ada', 'Turing', 'Grace'])
            rows.value[1].name = 'Alan'
            wrapper.vm.$forceUpdate()
            await nextTick()
            expect(cells(wrapper)).toEqual(['Ada', 'Alan', 'Grace'])
        })

        it('shows changed columns after $forceUpdate()', async () => {
            const columns = markRaw([{ title: 'A' }])
            const wrapper = mount({
                components,
                setup: () => ({ columns, rows: createRows().slice(0, 1) }),
                template: `<b-table :data="rows">
                    <b-table-column v-for="(c, i) in columns" :key="i" :label="c.title" v-slot="{ row }">
                        {{ c.title + row.id }}
                    </b-table-column>
                </b-table>`,
            })
            columns[0].title = 'B'
            columns.push({ title: 'C' })
            wrapper.findComponent(BTable).vm.$forceUpdate()
            await nextTick()
            expect(cells(wrapper)).toEqual(['B1', 'C1'])
            expect(wrapper.findAll('th').map((header) => header.text())).toEqual(['B', 'C'])
        })

        it('shows changed rows after $forceUpdate()', async () => {
            const rows = createRows()
            const { wrapper } = page(rows)
            rows[1].name = 'Turing'
            wrapper.findComponent(BTable).vm.$forceUpdate()
            await nextTick()
            expect(cells(wrapper)).toEqual(['Ada', 'Turing', 'Grace'])
        })
    })

    it('has transitions only in a table with details', async () => {
        const wrapper = mount(BTable, { props: { data: createRows() } })
        const transitions = () => wrapper.findAllComponents({ name: 'transition' })
        const html = () => wrapper.html({ raw: true }).replace(/<\/?transition-stub[^>]*>/g, '')
        expect(transitions()).toHaveLength(0)
        const before = html()
        await wrapper.setProps({ detailed: true, showDetailIcon: false })
        expect(transitions()).toHaveLength(3)
        expect(html()).toBe(before)
    })

    it('passes the row and its place to the events', async () => {
        const onCellclick = vi.fn()
        const onSelect = vi.fn()
        const onClick = vi.fn()
        const data = createRows()
        const wrapper = mount(BTable, {
            props: { data, columns: [{ label: 'Id', field: 'id' }] },
            attrs: { onCellclick, onSelect, onClick },
        })
        await wrapper.findAll('td')[1].trigger('click')
        expect(onCellclick).toHaveBeenCalledWith(data[1], expect.anything(), 1, 0)
        expect(onSelect).toHaveBeenCalledWith(data[1], undefined)
        const orders = [onCellclick, onClick, onSelect].map((fn) => fn.mock.invocationCallOrder[0])
        expect(orders).toEqual([...orders].sort((a, b) => a - b))
    })
})
