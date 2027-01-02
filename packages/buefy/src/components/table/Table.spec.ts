import '@testing-library/jest-dom/vitest'
import { defineAsyncComponent, reactive, shallowRef, toRaw } from 'vue'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { config, flushPromises, mount, shallowMount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import BInput from '@components/input/Input.vue'
import BPagination from '@components/pagination/Pagination.vue'
import type { BTableProps } from '@components/props'
import BTable from '@components/table/Table.vue'
import BTableColumn from '@components/table/TableColumn.vue'
import BTablePagination from '@components/table/TablePagination.vue'
import type { ITableColumn, ModifierKeys } from '@components/table/types'
import { BuefyOptions } from '@utils/BuefyOptions'
import buefyConfig, { setOptions } from '@utils/config'
import { part, stateClass } from '../../../test-adapters/parts'

const noModifiers: ModifierKeys = { shiftKey: false, altKey: false, ctrlKey: false }
const shiftModifier: ModifierKeys = { shiftKey: true, altKey: false, ctrlKey: false }

// they hold the table itself, so shallowMount() must not stub them
config.global.stubs = { BTableColumns: false, BTableContent: false, BTableRow: false }

describe('BTable', () => {
    let wrapper: VueWrapper<InstanceType<typeof BTable>>
    beforeEach(() => {
        wrapper = shallowMount(BTable)
    })

    const tableCols = shallowMount(BTable, {
        props: {
            columns: [
                { label: 'default', width: '100px' },
                { label: 'pecent', width: '50%' },
                { label: 'fixed_num', width: 100 },
                { label: 'fixed_str', width: '100' },
            ],
        },
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTable')

        expect(tableCols.vm).toBeTruthy()
        expect(tableCols.vm.$options.name).toBe('BTable')
    })

    it('has the filter row visible when searchable', async () => {
        await wrapper.setProps({
            columns: [
                {
                    field: 'id',
                    label: 'ID',
                    width: '40',
                    numeric: true,
                },
            ],
        })
        // Don't show if no searchable column
        expect(wrapper.vm.hasSearchablenewColumns).toBe(false)
        // Show if one or more searchable column
        await wrapper.setProps({
            columns: [
                {
                    field: 'id',
                    label: 'ID',
                    width: '40',
                    numeric: true,
                    searchable: true,
                },
            ],
        })
        expect(wrapper.vm.hasSearchablenewColumns).toBe(true)
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('holds columns', () => {
        const headers = tableCols.findAll('th')

        expect(headers.length).toBeGreaterThanOrEqual(4)

        const cols = headers.filter((th) => {
            const div = th.find('div')

            return div.exists()
        })

        expect(cols.length).toBe(4)
        expect(cols[0].attributes('style')).toBe('width: 100px;')
        expect(cols[1].attributes('style')).toBe('width: 50%;')
        expect(cols[2].attributes('style')).toBe('width: 100px;')
        expect(cols[3].attributes('style')).toBe('width: 100px;')
    })

    describe('cells of the columns prop', () => {
        const cell = (value: unknown, column = {}) =>
            mount(BTable, {
                props: {
                    data: [{ name: value }],
                    columns: [{ field: 'name', label: 'Name', ...column }],
                },
            }).find('td')

        it('shows HTML in a value as text', () => {
            const html = '<img src="x" onerror="window.buefyTableHtml = 1"><b>Ada</b>'
            const td = cell(html)
            expect(td.find('img').exists()).toBe(false)
            expect(td.find('b').exists()).toBe(false)
            expect(td.text()).toBe(html)
        })

        it('shows HTML in a nested value as text', () => {
            const td = mount(BTable, {
                props: {
                    data: [{ user: { name: '<b>Ada</b>' } }],
                    columns: [{ field: 'user.name', label: 'Name' }],
                },
            }).find('td')
            expect(td.find('b').exists()).toBe(false)
            expect(td.text()).toBe('<b>Ada</b>')
        })

        it('renders HTML in a value with renderHtml', () => {
            const td = cell('<b>Ada</b> &amp; Alan', { renderHtml: true })
            expect(td.find('b').text()).toBe('Ada')
            expect(td.text()).toBe('Ada & Alan')
        })

        it.each(['false', 'true', 1])('shows text for %j as renderHtml', (renderHtml) => {
            expect(cell('<b>Ada</b>', { renderHtml }).text()).toBe('<b>Ada</b>')
        })

        it('reacts to a change of renderHtml', async () => {
            const wrapper = mount(BTable, {
                props: {
                    data: [{ name: '<b>Ada</b>' }],
                    columns: [{ field: 'name', label: 'Name', renderHtml: true }],
                },
            })
            expect(wrapper.find('td b').exists()).toBe(true)
            await wrapper.setProps({ columns: [{ field: 'name', label: 'Name' }] })
            expect(wrapper.find('td b').exists()).toBe(false)
            expect(wrapper.find('td').text()).toBe('<b>Ada</b>')
            await wrapper.setProps({
                columns: [{ field: 'name', label: 'Name', renderHtml: true }],
            })
            expect(wrapper.find('td b').text()).toBe('Ada')
        })

        it.each([
            ['a string', 'Ada', 'Ada'],
            ['an entity', 'Ada &amp; Alan', 'Ada &amp; Alan'],
            ['null', null, ''],
            ['undefined', undefined, ''],
            ['zero', 0, '0'],
            ['a number', 1.5, '1.5'],
            ['true', true, 'true'],
            ['false', false, 'false'],
            ['an object', { first: 'Ada' }, '[object Object]'],
            ['an array', ['Ada', 'Alan'], 'Ada,Alan'],
            ['an object without a prototype', Object.create(null), ''],
        ])('shows %s in one span', (_, value, text) => {
            const td = cell(value)
            expect(td.element.children).toHaveLength(1)
            expect(td.element.firstElementChild!.tagName).toBe('SPAN')
            expect(td.element.firstElementChild!.textContent).toBe(text)
        })

        it.each([
            ['null', null, ''],
            ['zero', 0, '0'],
            ['false', false, 'false'],
            ['an array', ['Ada', 'Alan'], 'Ada,Alan'],
        ])('shows %s the same with renderHtml', (_, value, text) => {
            expect(cell(value, { renderHtml: true }).text()).toBe(text)
        })

        it('still searches and sorts by the value', async () => {
            const wrapper = mount(BTable, {
                props: {
                    data: [{ name: '<i>Bo</i>' }, { name: '<b>Al</b>' }],
                    columns: [{ field: 'name', label: 'Name', sortable: true, searchable: true }],
                    defaultSort: 'name',
                },
            })
            const names = () => wrapper.findAll('td').map((td) => td.text())
            expect(names()).toEqual(['<b>Al</b>', '<i>Bo</i>'])
            wrapper.vm.filters.name = '<i>'
            await wrapper.vm.$nextTick()
            expect(names()).toEqual(['<i>Bo</i>'])
        })
    })

    describe('Sticky columns', () => {
        it('gives stacked sticky columns distinct left offsets, in header and body', () => {
            const stickyWrapper = shallowMount(BTable, {
                props: {
                    columns: [
                        { label: 'ID', field: 'id', width: 40, sticky: true },
                        { label: 'Name', field: 'name' },
                        { label: 'Date', field: 'date', width: 60, sticky: true },
                    ],
                    data: [{ id: 1, name: 'Jesse', date: '2016/10/15' }],
                },
                // body cells render through `<b-slot-component tag="td">`;
                // un-stub it so the real `<td>` (and its style) renders.
                global: { stubs: { BSlotComponent: false } },
            })

            const headerSticky = stickyWrapper.findAll(part('table.header-cell', 'sticky'))
            expect(headerSticky).toHaveLength(2)
            expect(headerSticky[0].attributes('style')).toContain('left: 0px;')
            expect(headerSticky[1].attributes('style')).toContain('left: 40px;')

            const bodySticky = stickyWrapper.findAll(part('table.cell', 'sticky'))
            expect(bodySticky).toHaveLength(2)
            expect(bodySticky[0].attributes('style')).toContain('left: 0px;')
            expect(bodySticky[1].attributes('style')).toContain('left: 40px;')
        })

        it('folds the sticky checkbox width into a sticky data column offset', () => {
            const stickyWrapper = shallowMount(BTable, {
                props: {
                    checkable: true,
                    stickyCheckbox: true,
                    checkboxPosition: 'left',
                    columns: [{ label: 'ID', field: 'id', width: 40, sticky: true }],
                    data: [{ id: 1 }],
                },
            })

            const headerSticky = stickyWrapper.find(part('table.header-cell', 'sticky'))
            expect(headerSticky.attributes('style')).toContain('left: 40px;')
        })

        it('falls back to left: 0px for a sticky column with no resolvable width', () => {
            const stickyWrapper = shallowMount(BTable, {
                props: {
                    columns: [{ label: 'Name', field: 'name', sticky: true }],
                    data: [{ name: 'Jesse' }],
                },
            })

            const headerSticky = stickyWrapper.find(part('table.header-cell', 'sticky'))
            expect(headerSticky.attributes('style')).toContain('left: 0px;')
        })
    })

    describe('Selectable', () => {
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'John' },
            { id: 3, name: 'Tina' },
            { id: 4, name: 'Anne' },
            { id: 5, name: 'Clarence' },
        ]
        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: {
                    columns: [
                        { label: 'ID', field: 'id' },
                        { label: 'Name', field: 'name' },
                    ],
                    data,
                },
            })
        })

        it('unselected( no column-row-key )', () => {
            expect(wrapper.findAll(part('table.row', 'selected'))).toHaveLength(0)
        })

        it('unselected( column-row-key )', async () => {
            await wrapper.setProps({
                customRowKey: 'id',
            })
            expect(wrapper.findAll(part('table.row', 'selected'))).toHaveLength(0)
        })

        it('compare by instance itself', async () => {
            await wrapper.setProps({
                selected: data[0],
            })
            const rows = wrapper.findAll('tbody tr')
            expect(rows[0].classes()).toContain(stateClass('table.row', 'selected'))
        })

        describe('raw selected row vs reactive visible rows', () => {
            beforeEach(async () => {
                // paginating makes visibleData a plain slice of reactive rows, whose indexOf
                // (unlike a reactive array's) does not fall back to raw-object matching
                await wrapper.setProps({
                    selected: data[2],
                    focusable: true,
                    paginated: true,
                    perPage: 4,
                })
            })

            it('holds reactive visible rows while selected is the raw object', () => {
                expect(wrapper.vm.visibleData[2]).not.toBe(data[2])
                expect(toRaw(wrapper.vm.visibleData[2])).toBe(data[2])
            })

            const lastSelected = () => {
                const emitted = wrapper.emitted('update:selected')!
                return toRaw(emitted[emitted.length - 1][0])
            }

            it('selects the next row on ArrowDown', async () => {
                await wrapper.find('table').trigger('keydown', { key: 'ArrowDown' })
                expect(lastSelected()).toBe(data[3])
            })

            it('selects the previous row on ArrowUp', async () => {
                await wrapper.find('table').trigger('keydown', { key: 'ArrowUp' })
                expect(lastSelected()).toBe(data[1])
            })

            it('only emits click when the selected row is clicked again', async () => {
                await wrapper.findAll('tbody tr')[2].trigger('click')
                expect(wrapper.emitted('click')).toHaveLength(1)
                expect(wrapper.emitted('select')).toBeUndefined()
                expect(wrapper.emitted('update:selected')).toBeUndefined()
            })
        })

        it('target data and key match', async () => {
            await wrapper.setProps({
                selected: data[1],
                customRowKey: 'id',
            })
            const rows = wrapper.findAll('tbody tr')
            expect(rows[1].classes()).toContain(stateClass('table.row', 'selected'))
        })

        it('clear data', async () => {
            await wrapper.setProps({
                selected: data[0],
                customRowKey: 'id',
            })
            const rows = wrapper.findAll('tbody tr')
            expect(rows[0].classes()).toContain(stateClass('table.row', 'selected'))

            await wrapper.setProps({
                selected: undefined,
            })
            expect(wrapper.findAll(part('table.row', 'selected'))).toHaveLength(0)
        })
    })

    describe('Searchable', () => {
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'João' },
            { id: 3, name: 'Tina' },
            { id: 4, name: 'Anne' },
            { id: 5, name: 'Clarence' },
        ]
        let headRows: DOMWrapper<Element>[]
        let bodyRows: DOMWrapper<Element>[]
        let searchInput: VueWrapper<InstanceType<typeof BInput>>

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: {
                    columns: [
                        { label: 'ID', field: 'id', numeric: true },
                        { label: 'Name', field: 'name', searchable: true },
                    ],
                    data,
                },
            })
            headRows = wrapper.findAll('thead tr')
            bodyRows = wrapper.findAll('tbody tr')
            searchInput = wrapper.findComponent(BInput)
        })

        it('displays filter row when at least one column is searchable', () => {
            expect(headRows).toHaveLength(2)
        })

        it('displays filter input only on searchable columns', () => {
            const filterCells = headRows[1].findAll(part('table.search-content'))

            expect(filterCells[0].element).toBeEmptyDOMElement() // ID column is not searchable
            expect(filterCells[1].findComponent(BInput).exists()).toBe(true) // Name column is searchable
        })

        it('displays all data', () => {
            expect(bodyRows).toHaveLength(5)
        })

        it('displays filtered data when searching', async () => {
            searchInput.vm.$emit('update:modelValue', 'J')
            await searchInput.vm.$nextTick() // makes sure the DOM is updated
            bodyRows = wrapper.findAll('tbody tr')

            expect(bodyRows).toHaveLength(2) // Jesse and João
        })

        it('displays filtered data when searching by name without accent', async () => {
            searchInput.vm.$emit('update:modelValue', 'Joao')
            await searchInput.vm.$nextTick() // makes sure the DOM is updated
            bodyRows = wrapper.findAll('tbody tr')

            expect(bodyRows).toHaveLength(1) // João
        })

        it('displays filtered data when searching by name with accent', async () => {
            searchInput.vm.$emit('update:modelValue', 'João')
            await searchInput.vm.$nextTick() // makes sure the DOM is updated
            bodyRows = wrapper.findAll('tbody tr')

            expect(bodyRows).toHaveLength(1) // João
        })

        // Regression for #4008: decimals and arrays have no `normalize` method
        it.each([
            ['a decimal', '2.5', [1.25, 2.5, 3]],
            ['an array', 'joao', [['Ana'], ['Ana', 'João'], []]],
        ])('searches a column holding %s', async (_name, search, values) => {
            await wrapper.setProps({
                columns: [
                    { label: 'Value', field: 'nested.value', numeric: true, searchable: true },
                ],
                data: values.map((value, id) => ({ id, nested: { value } })),
            })
            wrapper.findComponent(BInput).vm.$emit('update:modelValue', search)
            await wrapper.vm.$nextTick()

            expect(wrapper.vm.newData.map((row) => row.id)).toEqual([1])
        })

        it('displays filtered data when searching and updating data', async () => {
            searchInput.vm.$emit('update:modelValue', 'J')
            await wrapper.setProps({
                data: [...data, { id: 6, name: 'Justin' }],
            })
            bodyRows = wrapper.findAll('tbody tr')

            expect(bodyRows).toHaveLength(3) // Jesse, João and Justin
        })

        it('debounce search filtering when debounce-search is defined', async () => {
            vi.useFakeTimers()
            await wrapper.setProps({
                debounceSearch: 1000,
            })
            for (let i = 0; i < 10; i++) {
                searchInput.vm.$emit('update:modelValue', 'J'.repeat(10 - i))
                vi.advanceTimersByTime(500)
                await wrapper.vm.$nextTick() // makes sure the DOM is updated
                bodyRows = wrapper.findAll('tbody tr')
                expect(bodyRows).toHaveLength(5) // No filtering yet
            }
            vi.advanceTimersByTime(1000)
            await wrapper.vm.$nextTick() // makes sure the DOM is updated
            bodyRows = wrapper.findAll('tbody tr')
            expect(bodyRows).toHaveLength(2) // Filtering after debounce
            vi.useRealTimers()
        })
    })

    describe('Sortable', () => {
        let wrapper: VueWrapper<InstanceType<typeof BTable>>
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'João' },
            { id: 3, name: 'Tina' },
            { id: 4, name: 'Anne' },
            { id: 5, name: 'Clarence' },
        ]
        const columnsData = [
            {
                field: 'id',
                label: 'ID',
                numeric: true,
                sortable: true,
            },
            {
                field: 'name',
                label: 'Name',
                sortable: true,
            },
        ]
        let columns: ITableColumn[]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: {
                    columns: columnsData,
                    data,
                },
            })
            // columnsData is transformed into newColumns with new objects
            columns = wrapper.vm.newColumns
        })

        it('should be able to sort by ID', () => {
            const sorted = [...data]
            wrapper.vm.sort(columns[0])
            expect(toRaw(wrapper.vm.currentSortColumn)).toBe(toRaw(columns[0]))
            expect(wrapper.vm.isAsc).toBe(true)
            expect(wrapper.vm.visibleData).toEqual(sorted)
            // toggles
            wrapper.vm.sort(columns[0])
            expect(wrapper.vm.isAsc).toBe(false)
            expect(wrapper.vm.visibleData).toEqual(sorted.reverse())
        })

        it('should be able to sort by Name', () => {
            const sorted = [data[3], data[4], data[0], data[1], data[2]]
            wrapper.vm.sort(columns[1])
            expect(toRaw(wrapper.vm.currentSortColumn)).toBe(toRaw(columns[1]))
            expect(wrapper.vm.isAsc).toBe(true)
            expect(wrapper.vm.visibleData).toEqual(sorted)
            // toggles
            wrapper.vm.sort(columns[1])
            expect(wrapper.vm.isAsc).toBe(false)
            expect(wrapper.vm.visibleData).toEqual(sorted.reverse())
        })
    })

    describe('Sorted by default', () => {
        const mountSorted = (props: object) =>
            mount(BTable, {
                props: {
                    data: ['b', 'c', 'a'].map((name) => ({ name })),
                    columns: [{ field: 'name', label: 'Name', sortable: true }] as ITableColumn[],
                    defaultSort: ['name', 'desc'],
                    ...props,
                },
            })
        const names = (table: ReturnType<typeof mountSorted>) =>
            table.findAll('tbody tr').map((row) => row.text())

        it('is sorted from the first render, without an event', async () => {
            const table = mountSorted({})
            expect(names(table)).toEqual(['c', 'b', 'a'])
            await table.vm.$nextTick()
            expect(names(table)).toEqual(['c', 'b', 'a'])
            expect(table.emitted('sort')).toBeUndefined()

            await table.find('th').trigger('click')
            expect(names(table)).toEqual(['a', 'b', 'c'])
            expect(table.emitted('sort')).toHaveLength(1)
            expect(table.emitted('sort')![0].slice(0, 2)).toEqual(['name', 'asc'])
        })

        it('leaves the rows to the backend', async () => {
            const table = mountSorted({ backendSorting: true })
            await table.vm.$nextTick()
            expect(names(table)).toEqual(['b', 'c', 'a'])
            expect(table.find('th').attributes('aria-sort')).toBe('descending')
            expect(table.emitted('sort')).toBeUndefined()

            await table.find('th').trigger('click')
            expect(names(table)).toEqual(['b', 'c', 'a'])
            expect(table.emitted('sort')![0].slice(0, 2)).toEqual(['name', 'asc'])
        })

        it.each([
            ['all columns', ''],
            ['only the sorted column', '<b-table-column field="id" label="Id" sortable />'],
        ])('sorts with an async component for %s', async (_, first) => {
            const AsyncColumn = defineAsyncComponent(async () => ({
                components: { BTableColumn },
                template: `<b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column>`,
            }))
            const onSort = vi.fn()
            const page = mount({
                components: { AsyncColumn, BTable, BTableColumn },
                data: () => ({ rows: ['b', 'c', 'a'].map((name) => ({ name })) }),
                methods: { onSort },
                template: `<suspense>
                    <b-table :data="rows" :default-sort="['name', 'desc']" @sort="onSort">${first}<async-column /></b-table>
                </suspense>`,
            })
            await flushPromises()
            expect(page.findAll('tbody tr').map((row) => row.text())).toEqual(['c', 'b', 'a'])
            expect(onSort).not.toHaveBeenCalled()

            await page.find('th:last-child').trigger('click')
            expect(page.findAll('tbody tr').map((row) => row.text())).toEqual(['a', 'b', 'c'])
            expect(onSort).toHaveBeenCalledTimes(1)
        })

        describe.each(['columns', '<b-table-column>'])('with all %s added later', (source) => {
            const mountLate = (props: object = {}) =>
                mount({
                    components: { BTable, BTableColumn },
                    data: () => ({
                        props: { defaultSort: ['name', 'desc'], ...props },
                        rows: ['b', 'c', 'a'].map((name) => ({ name })),
                        columns: [] as object[],
                    }),
                    template:
                        source === 'columns'
                            ? `<b-table v-bind="props" :columns="columns" :data="rows" />`
                            : `<b-table v-bind="props" :data="rows"><b-table-column v-for="c in columns" v-bind="c" v-slot="{ row }">{{ row.name }}</b-table-column></b-table>`,
                })
            const columns = [{ field: 'name', label: 'Name', sortable: true }]
            const rows = (table: VueWrapper) => table.findAll('tbody tr').map((row) => row.text())
            const sorts = (table: VueWrapper) =>
                (table.findComponent(BTable).emitted('sort') ?? []).map((args) =>
                    (args as unknown[]).slice(0, 2),
                )

            it('sorts by default, and emits an event for each click', async () => {
                const table = mountLate()
                await table.setData({ columns })
                expect(rows(table)).toEqual(['c', 'b', 'a'])
                expect(table.find('th').attributes('aria-sort')).toBe('descending')
                expect(sorts(table)).toEqual([])

                await table.find('th').trigger('click')
                expect(rows(table)).toEqual(['a', 'b', 'c'])
                expect(sorts(table)).toEqual([['name', 'asc']])
            })

            it('sorts rows that arrive together with the columns', async () => {
                const table = mountLate()
                await table.setData({ columns, rows: [{ name: 'x' }, { name: 'z' }] })
                expect(rows(table)).toEqual(['z', 'x'])
                expect(sorts(table)).toEqual([])
            })

            it('sorts by default with sort-multiple', async () => {
                const table = mountLate({ sortMultiple: true })
                await table.setData({ columns })
                expect(rows(table)).toEqual(['c', 'b', 'a'])
            })

            it('emits the first click without default-sort', async () => {
                const table = mountLate({ defaultSort: undefined })
                await table.setData({ columns })
                expect(rows(table)).toEqual(['b', 'c', 'a'])
                await table.find('th').trigger('click')
                expect(sorts(table)).toEqual([['name', 'asc']])
            })

            it('leaves the rows to the backend', async () => {
                const table = mountLate({ backendSorting: true })
                await table.setData({ columns })
                expect(rows(table)).toEqual(['b', 'c', 'a'])
                expect(table.find('th').attributes('aria-sort')).toBe('descending')
                expect(sorts(table)).toEqual([])
                await table.find('th').trigger('click')
                expect(sorts(table)).toEqual([['name', 'asc']])
            })
        })

        it('sorts when its content is stubbed', () => {
            const table = shallowMount(BTable, {
                props: {
                    data: [{ name: 'b' }, { name: 'a' }],
                    columns: [{ field: 'name', label: 'Name', sortable: true }] as ITableColumn[],
                    defaultSort: 'name',
                },
                global: { stubs: { BTableContent: true } },
            })
            expect(table.vm.visibleData.map((row) => row.name)).toEqual(['a', 'b'])
            expect(table.emitted('sort')).toBeUndefined()
        })

        it('marks no column when none is sorted', async () => {
            const table = mount({
                components: { BTable, BTableColumn },
                template: `<b-table :data="[{}]"><b-table-column label="Actions" /></b-table>`,
            })
            await table.vm.$nextTick()
            expect(table.find(part('table.header-cell', 'sorted')).exists()).toBe(false)
        })

        it('sorts only once by sort-multiple-data', async () => {
            const table = mountSorted({
                defaultSort: undefined,
                sortMultiple: true,
                sortMultipleData: [{ field: 'name', order: 'asc' }],
            })
            await table.vm.$nextTick()
            expect(names(table)).toEqual(['a', 'b', 'c'])
        })

        describe('with sort-multiple', () => {
            const people = {
                sortMultiple: true,
                data: [
                    { name: 'a', age: 2 },
                    { name: 'b', age: 2 },
                    { name: 'b', age: 1 },
                ],
                columns: [
                    { field: 'name', label: 'Name', sortable: true },
                    { field: 'age', label: 'Age', sortable: true },
                ],
            }

            it('is the first column to sort by', async () => {
                const table = mountSorted(people)
                expect(names(table)).toEqual(['b2', 'b1', 'a2'])
                const [name, age] = table.findAll('th')
                expect(name.attributes('aria-sort')).toBe('descending')

                // the order of the default doesn't apply to other columns
                await age.trigger('click')
                expect(age.attributes('aria-sort')).toBe('ascending')
                expect(names(table)).toEqual(['b1', 'b2', 'a2'])

                await name.trigger('click')
                expect(names(table)).toEqual(['a2', 'b1', 'b2'])
                expect(table.emitted('sort')).toBeUndefined()
            })

            it('uses the custom sort of the column', () => {
                const customSort = (a: { age: number }, b: { age: number }) => a.age - b.age
                const columns = [{ ...people.columns[0], customSort }, people.columns[1]]
                expect(names(mountSorted({ ...people, columns }))).toEqual(['b1', 'a2', 'b2'])
            })

            it('sorts only by the default again with initSort()', async () => {
                const table = mountSorted(people)
                await table.findAll('th')[1].trigger('click')
                table.vm.initSort()
                expect(table.vm.sortMultipleDataLocal).toMatchObject([
                    { field: 'name', order: 'desc' },
                ])
            })

            it('works like a click without the key for several columns', async () => {
                const table = mountSorted({ ...people, sortMultipleKey: 'shiftKey' })
                expect(names(table)).toEqual(['b2', 'b1', 'a2'])
                await table.find('th').trigger('click')
                expect(names(table)).toEqual(['a2', 'b2', 'b1'])
            })

            it('adds the first column with the key in ascending order', async () => {
                const table = mountSorted({ ...people, sortMultipleKey: 'shiftKey' })
                await table.findAll('th')[1].trigger('click', { shiftKey: true })
                expect(table.vm.sortMultipleDataLocal).toMatchObject([
                    { field: 'age', order: 'asc' },
                ])
            })

            it('adds a column in the order of the last click', async () => {
                const table = mountSorted({ ...people, sortMultipleKey: 'shiftKey' })
                const [name, age] = table.findAll('th')
                await name.trigger('click')
                await name.trigger('click')
                await age.trigger('click', { shiftKey: true })
                expect(table.vm.sortMultipleDataLocal).toMatchObject([
                    { field: 'age', order: 'desc' },
                ])
            })

            it('ignores a column that is not sortable', () => {
                const columns = [{ ...people.columns[0], sortable: false }, people.columns[1]]
                expect(names(mountSorted({ ...people, columns }))).toEqual(['a2', 'b2', 'b1'])
            })

            it('leaves the rows to the backend', async () => {
                const table = mountSorted({ ...people, backendSorting: true })
                expect(names(table)).toEqual(['a2', 'b2', 'b1'])
                expect(table.find('th').attributes('aria-sort')).toBe('descending')
                await table.vm.$nextTick()
                expect(table.emitted('sort')).toBeUndefined()
            })

            it('prefers sort-multiple-data', () => {
                const table = mountSorted({
                    ...people,
                    backendSorting: true,
                    sortMultipleData: [{ field: 'age', order: 'asc' }],
                })
                expect(table.findAll('th').map((th) => th.attributes('aria-sort'))).toEqual([
                    'none',
                    'ascending',
                ])
            })
        })
    })

    describe('Multi-sortable', () => {
        let wrapper: VueWrapper<InstanceType<typeof BTable>>
        const data = [
            { id: 1, name: 'Jesse', age: 23 },
            { id: 2, name: 'João', age: 22 },
            { id: 3, name: 'Tina', age: 22 },
            { id: 4, name: 'Anne', age: 23 },
            { id: 5, name: 'Clarence', age: 22 },
        ]
        const columnsData = [
            {
                field: 'id',
                label: 'ID',
            },
            {
                field: 'name',
                label: 'Name',
                sortable: true,
            },
            {
                field: 'age',
                label: 'Age',
                numeric: true,
                sortable: true,
            },
        ]
        let columns: ITableColumn[]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: {
                    columns: columnsData,
                    data,
                    sortMultiple: true,
                },
            })
            // columnsData is transformed into newColumns with new objects
            columns = wrapper.vm.newColumns
        })

        it('should be able to sort by Age then Name', () => {
            wrapper.vm.sort(columns[2])
            wrapper.vm.sort(columns[1])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'age', order: 'asc' },
                { field: 'name', order: 'asc' },
            ])
            expect(wrapper.vm.visibleData).toEqual([data[4], data[1], data[2], data[3], data[0]])
            // toggles age
            wrapper.vm.sort(columns[2])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'age', order: 'desc' },
                { field: 'name', order: 'asc' },
            ])
            expect(wrapper.vm.visibleData).toEqual([data[3], data[0], data[4], data[1], data[2]])
            // toggles name
            wrapper.vm.sort(columns[1])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'age', order: 'desc' },
                { field: 'name', order: 'desc' },
            ])
            expect(wrapper.vm.visibleData).toEqual([data[0], data[3], data[2], data[1], data[4]])
        })
    })

    describe('Sortable with custom sort', () => {
        let wrapper: VueWrapper<InstanceType<typeof BTable>>
        const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const data = weekdays.map((day, i) => ({
            id: i + 1,
            day,
        }))
        const customSort = vi.fn((a, b, isAsc) => {
            const ord = weekdays.indexOf(a.day) - weekdays.indexOf(b.day)
            return isAsc ? ord : -ord
        })
        const columnsData = [
            {
                field: 'id',
                label: 'ID',
                numeric: true,
            },
            {
                field: 'day',
                label: 'Day',
                sortable: true,
                customSort,
            },
        ]
        let columns: ITableColumn[]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: {
                    columns: columnsData,
                    data,
                },
            })
            // columnsData is transformed into newColumns with new objects
            columns = wrapper.vm.newColumns
        })

        afterEach(() => {
            customSort.mockClear()
        })

        it('should be able to sort by Day with custom sort', async () => {
            const sorted = [...data]
            wrapper.vm.sort(columns[1])
            expect(toRaw(wrapper.vm.currentSortColumn)).toBe(toRaw(columns[1]))
            expect(wrapper.vm.isAsc).toBe(true)
            expect(wrapper.vm.visibleData).toEqual(sorted)
            expect(customSort).toHaveBeenCalled()
            // toggles
            wrapper.vm.sort(columns[1])
            expect(wrapper.vm.isAsc).toBe(false)
            expect(wrapper.vm.visibleData).toEqual(sorted.reverse())
        })
    })

    describe('Multi-sortable with custom sort', () => {
        let wrapper: VueWrapper<InstanceType<typeof BTable>>
        const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const data = [
            { id: 1, day: 'Sun', fee: 15 },
            { id: 2, day: 'Mon', fee: 12 },
            { id: 3, day: 'Tue', fee: 12 },
            { id: 4, day: 'Wed', fee: 12 },
            { id: 5, day: 'Thu', fee: 12 },
            { id: 6, day: 'Fri', fee: 12 },
            { id: 7, day: 'Sat', fee: 15 },
        ]
        const dayCustomSort = vi.fn((a, b, isAsc) => {
            const ord = weekdays.indexOf(a.day) - weekdays.indexOf(b.day)
            return isAsc ? ord : -ord
        })
        const feeCustomSort = vi.fn((a, b, isAsc) => {
            const ord = a.fee - b.fee
            return isAsc ? -ord : ord
        })
        const columnsData = [
            {
                field: 'id',
                label: 'ID',
                numeric: true,
            },
            {
                field: 'day',
                label: 'Day',
                sortable: true,
                customSort: dayCustomSort,
            },
            {
                field: 'fee',
                label: 'Fee',
                sortable: true,
                customSort: feeCustomSort,
            },
        ]
        let columns: ITableColumn[]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: {
                    columns: columnsData,
                    data,
                    sortMultiple: true,
                },
            })
            columns = wrapper.vm.newColumns
        })

        afterEach(() => {
            dayCustomSort.mockClear()
            feeCustomSort.mockClear()
        })

        it('should be able to sort by Fee then Day with custom sort', () => {
            wrapper.vm.sort(columns[2])
            wrapper.vm.sort(columns[1])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'fee', order: 'asc', customSort: feeCustomSort },
                { field: 'day', order: 'asc', customSort: dayCustomSort },
            ])
            expect(wrapper.vm.visibleData).toEqual([
                data[0],
                data[6],
                data[1],
                data[2],
                data[3],
                data[4],
                data[5],
            ])
            expect(feeCustomSort).toHaveBeenCalled()
            expect(dayCustomSort).toHaveBeenCalled()
            // toggles fee
            wrapper.vm.sort(columns[2])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'fee', order: 'desc', customSort: feeCustomSort },
                { field: 'day', order: 'asc', customSort: dayCustomSort },
            ])
            expect(wrapper.vm.visibleData).toEqual([
                data[1],
                data[2],
                data[3],
                data[4],
                data[5],
                data[0],
                data[6],
            ])
            // toggles day
            wrapper.vm.sort(columns[1])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'fee', order: 'desc', customSort: feeCustomSort },
                { field: 'day', order: 'desc', customSort: dayCustomSort },
            ])
            expect(wrapper.vm.visibleData).toEqual([
                data[5],
                data[4],
                data[3],
                data[2],
                data[1],
                data[6],
                data[0],
            ])
        })

        it('should be able to remove column from sort (Fee+Day → Day)', () => {
            wrapper.vm.sort(columns[2])
            wrapper.vm.sort(columns[1])
            wrapper.vm.sort(columns[1]) // day → descending order
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'fee', order: 'asc', customSort: feeCustomSort },
                { field: 'day', order: 'desc', customSort: dayCustomSort },
            ])
            expect(wrapper.vm.visibleData).toEqual([
                data[6],
                data[0],
                data[5],
                data[4],
                data[3],
                data[2],
                data[1],
            ])
            // removes fee
            wrapper.vm.removeSortingPriority(columns[2])
            expect(wrapper.vm.sortMultipleDataLocal).toEqual([
                { field: 'day', order: 'desc', customSort: dayCustomSort },
            ])
            expect(wrapper.vm.visibleData).toEqual([
                data[6],
                data[5],
                data[4],
                data[3],
                data[2],
                data[1],
                data[0],
            ])
        })
    })

    describe('Checkable', () => {
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'John' },
            { id: 3, name: 'Tina' },
        ]
        const columns = [
            { label: 'ID', field: 'id' },
            { label: 'Name', field: 'name' },
        ]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: { columns, data, checkable: true },
            })
        })

        it('checks and unchecks a single row', () => {
            wrapper.vm.checkRow(data[0], 0, noModifiers)
            expect(wrapper.vm.newCheckedRows).toEqual([data[0]])
            expect(wrapper.emitted('check')![0]).toEqual([[data[0]], data[0]])
            expect(wrapper.emitted('update:checkedRows')![0]).toEqual([[data[0]]])

            wrapper.vm.checkRow(data[0], 0, noModifiers)
            expect(wrapper.vm.newCheckedRows).toEqual([])
        })

        it('checks a range of rows with shift-click', () => {
            wrapper.vm.checkRow(data[0], 0, noModifiers)
            wrapper.vm.checkRow(data[2], 2, shiftModifier)
            expect(wrapper.vm.newCheckedRows).toEqual(data)
        })

        it('checks and unchecks all rows via checkAll', () => {
            wrapper.vm.checkAll()
            expect(wrapper.vm.newCheckedRows).toEqual(data)
            expect(wrapper.vm.isAllChecked).toBe(true)
            expect(wrapper.emitted('check-all')![0]).toEqual([data])

            wrapper.vm.checkAll()
            expect(wrapper.vm.newCheckedRows).toEqual([])
            expect(wrapper.vm.isAllChecked).toBe(false)
        })

        it('respects isRowCheckable when checking all', async () => {
            await wrapper.setProps({
                isRowCheckable: (row: { id: number }) => row.id !== 2,
            })
            wrapper.vm.checkAll()
            expect(wrapper.vm.newCheckedRows).toEqual([data[0], data[2]])
        })

        describe('names of the checkboxes', () => {
            const mountTable = (props: BTableProps) =>
                mount(BTable, { props: { checkable: true, ...props } })
            const text = (element?: Element) => element?.textContent?.replace(/\s+/g, ' ').trim()
            /**
             * The names without what a browser leaves out of them, such as hidden text.
             * test-browser/table-checkbox-names.spec.ts asks a browser.
             */
            const names = (table: VueWrapper) =>
                table.findAll('input[type="checkbox"]').map((input) => {
                    const ids = input.attributes('aria-labelledby')?.split(' ')
                    const texts = ids?.map((id) => text(table.find(`[id="${id}"]`).element))
                    return texts?.filter(Boolean).join(' ') || input.attributes('aria-label')
                })
            const attributes = (table: VueWrapper) =>
                table.findAll('tbody input[type="checkbox"]').map((input) => input.attributes())

            it.each(['left', 'right'])('tell the rows apart, %s', (checkboxPosition) => {
                const table = mountTable({
                    data,
                    columns: [
                        { label: 'Name', field: 'name' },
                        { label: 'ID', field: 'id' },
                    ],
                    checkboxPosition,
                })
                expect(names(table)).toEqual([
                    'Select all rows',
                    'Select row Jesse',
                    'Select row John',
                    'Select row Tina',
                ])
                // it would name nothing there
                expect(table.find('label[aria-label]').exists()).toBe(false)
            })

            it('point to the first cell of the row, and to the text of Buefy', () => {
                const table = mountTable({ data: data.slice(0, 1), columns })
                const [input] = table.findAll('tbody input')
                const [before, cell] = input.attributes('aria-labelledby')!.split(' ')
                expect(before).toMatch(/^b-table-\d+-before$/)
                expect(cell).toMatch(/^b-table-\d+-1$/)
                expect(table.find(`span[id="${before}"]`).attributes('hidden')).toBe('')
                expect(table.find(`span[id="${before}"]`).text()).toBe('Select row')
                expect(table.find(part('table.cell')).attributes('id')).toBe(cell)
                expect(table.findAll('tbody [id]')).toHaveLength(1)
                // for a browser that finds none of them
                expect(input.attributes('aria-label')).toBe('Select row')
            })

            it('use ids that no other table has', () => {
                const tables = mount({
                    components: { BTable },
                    data: () => ({ data, columns }),
                    template: `<div>
                        <b-table v-for="i in 2" :key="i" :data="data" :columns="columns" checkable />
                    </div>`,
                })
                const ids = tables.findAll('[id]').map((element) => element.attributes('id'))
                expect(ids).toHaveLength(8)
                expect(new Set(ids).size).toBe(8)
            })

            it('have no ids in a table without checkboxes', () => {
                const table = mount(BTable, { props: { data, columns } })
                expect(table.find('[id]').exists()).toBe(false)
            })

            const mountCells = (cell: string, rows: object[], attrs = '') =>
                mount({
                    components: { BTable, BTableColumn },
                    data: () => ({ rows, labels: { a: 'Active' } as Record<string, string> }),
                    template: `<b-table :data="rows" checkable ${attrs}>
                        <b-table-column field="secret" label="A" v-slot="{ row }">${cell}</b-table-column>
                        <b-table-column field="b" label="B" v-slot="{ row }">{{ row.b }}</b-table-column>
                    </b-table>`,
                })

            it.each([
                ['masked', '•••• {{ row.secret.slice(-4) }}', '4111111111111111', '•••• 1111'],
                ['mapped', '{{ labels[row.secret] }}', 'a', 'Active'],
                ['an entity', '<span v-html="row.secret" />', 'Tom &amp; Jerry', 'Tom & Jerry'],
            ])('take what the cell shows: %s', (_name, cell, secret, expected) => {
                const table = mountCells(cell, [{ secret }])
                expect(names(table)[1]).toBe(`Select row ${expected}`)
                expect(table.html()).not.toContain('4111111111111111')
            })

            it('have the place of the row if the table has no column', () => {
                const table = mountTable({ data, paginated: true, perPage: 2, currentPage: 2 })
                expect(attributes(table)).toEqual([
                    expect.objectContaining({ 'aria-label': 'Select row 3' }),
                ])
                expect(attributes(table)[0]).not.toHaveProperty('aria-labelledby')
            })

            it('follow a cell that changes without its row', async () => {
                const table = mountCells('{{ labels[row.secret] }}', [{ secret: 'a' }])
                const before = attributes(table)
                await table.setData({ labels: { a: 'Blocked' } })
                expect(names(table)[1]).toBe('Select row Blocked')
                expect(attributes(table)).toEqual(before)
            })

            const countUpdates = () => {
                const updated = vi.fn()
                const mixin = {
                    updated(this: { $options: { name?: string } }) {
                        updated(this.$options.name)
                    },
                }
                return { updated, global: { mixins: [mixin] } }
            }

            it.each([
                ['', {}],
                [' with keys', { customRowKey: 'id' }],
                [' with names of the app', { ariaCheckRowLabel: (row) => `Own ${row.name}` }],
            ] as [string, BTableProps][])(
                'render no checkbox again when the rows are sorted%s',
                async (_, props) => {
                    const { updated, global } = countUpdates()
                    const table = mount(BTable, {
                        props: { data, checkable: true, columns: [{ field: 'name' }], ...props },
                        global,
                    })
                    const before = attributes(table)
                    const start = props.ariaCheckRowLabel ? 'Own' : 'Select row'
                    expect(names(table)[1]).toBe(`${start} Jesse`)
                    await table.setProps({ data: [...data].reverse() })
                    expect(names(table)[1]).toBe(`${start} Tina`)
                    expect(updated).toHaveBeenCalledWith('BTableRow')
                    expect(updated).not.toHaveBeenCalledWith('BCheckbox')
                    // a row with a key moves with its checkbox
                    expect(attributes(table)).toEqual(
                        props.customRowKey ? [...before].reverse() : before,
                    )
                },
            )

            it('follow a row that changes in place', async () => {
                const rows = reactive([{ name: 'Jesse' }])
                const table = mountTable({ data: rows, columns: [{ field: 'name' }] })
                rows[0].name = 'Jess'
                await table.vm.$nextTick()
                expect(names(table)[1]).toBe('Select row Jess')
            })

            it('follow the columns, and a new place of the checkboxes', async () => {
                const table = mountTable({ data, columns })
                const reversed = ['Tina', 'John', 'Jesse'].map((name) => `Select row ${name}`)
                await table.setProps({ data: [...data].reverse(), columns: [...columns].reverse() })
                expect(names(table).slice(1)).toEqual(reversed)
                await table.setProps({ checkboxPosition: 'right' })
                expect(names(table).slice(1)).toEqual(reversed)
                await table.setProps({ checkable: false })
                expect(table.find('[id]').exists()).toBe(false)
                await table.setProps({ checkable: true })
                expect(names(table).slice(1)).toEqual(reversed)
                await table.setProps({ columns: [{ ...columns[1], visible: false }, columns[0]] })
                expect(names(table).slice(1)).toEqual([
                    'Select row 3',
                    'Select row 2',
                    'Select row 1',
                ])
                expect(table.findAll('tbody [id]')).toHaveLength(3)
            })

            it.each([
                ['Zeile {row} auswählen', 'Zeile Jesse auswählen', 'Zeile auswählen', 2],
                ['{row} auswählen', 'Jesse auswählen', 'auswählen', 1],
                ['Auswählen', 'Auswählen Jesse', 'Auswählen', 1],
                // nothing to fall back on but the place
                ['{row}', 'Jesse', '1', 0],
            ])('put the text of the app around the cell: %s', (checkRow, name, label, texts) => {
                // a table without options of its own gets the ones of all apps
                const before = buefyConfig
                onTestFinished(() => setOptions(before))
                const table = mount(BTable, {
                    props: { data, checkable: true, columns: [{ field: 'name' }] },
                    global: { plugins: [[BuefyOptions, { texts: { table: { checkRow } } }]] },
                })
                expect(names(table)[1]).toBe(name)
                expect(attributes(table)[0]['aria-label']).toBe(label)
                expect(table.findAll('span[hidden]')).toHaveLength(texts)
            })

            it('keep an id that the app gives the cell', () => {
                const table = mountTable({
                    data,
                    columns: [
                        {
                            field: 'name',
                            tdAttrs: (row) => ({ id: row.id === 2 ? undefined : `own-${row.id}` }),
                        },
                    ],
                })
                const ids = table.findAll(part('table.cell')).map((cell) => cell.element.id)
                expect(ids).toEqual(['own-1', expect.stringMatching(/^b-table-\d+-2$/), 'own-3'])
                expect(names(table).slice(1)).toEqual([
                    'Select row Jesse',
                    'Select row John',
                    'Select row Tina',
                ])
            })

            it('can come from the app', async () => {
                const table = mountTable({
                    data,
                    columns,
                    ariaCheckAllLabel: 'All people',
                    ariaCheckRowLabel: (row, index) => `${index}: ${row.name}`,
                })
                expect(names(table)).toEqual(['All people', '0: Jesse', '1: John', '2: Tina'])
                // the names of the app are the only ones
                expect(attributes(table)[0]).not.toHaveProperty('aria-label')
                expect(table.findAll('tbody td:not(.checkbox-cell)[id]')).toHaveLength(0)
                await table.setProps({ ariaCheckRowLabel: (row) => row.name })
                expect(names(table).slice(1)).toEqual(['Jesse', 'John', 'Tina'])
                await table.setProps({ ariaCheckRowLabel: (row) => (row.id === 1 ? '' : row.name) })
                expect(names(table).slice(1)).toEqual(['Select row 1', 'John', 'Tina'])
            })

            // the row used to look for its element after the update, where it had none (#4760)
            it('leave the page working when rows change inside a waiting <Suspense>', async () => {
                let finish = () => {}
                const Waiting = {
                    async setup() {
                        await new Promise<void>((resolve) => (finish = resolve))
                        return () => 'loaded'
                    },
                }
                const page = mount(
                    {
                        components: { BTable, BTableColumn, Waiting },
                        data: () => ({ rows: [{ name: 'Jesse' }], count: 0 }),
                        template: `<Suspense>
                            <div>
                                <b-table :data="rows" checkable>
                                    <b-table-column field="name" v-slot="{ row }">{{ row.name }}</b-table-column>
                                </b-table>
                                <Waiting />
                            </div>
                            <template #fallback>{{ count }}</template>
                        </Suspense>`,
                    },
                    { attachTo: document.body },
                )
                onTestFinished(() => page.unmount())
                await page.setData({ rows: [{ name: 'John' }] })
                await page.setData({ count: 1 })
                expect(page.text()).toBe('1')
                finish()
                await flushPromises()
                expect(page.text()).toContain('loaded')
                expect(names(page)[1]).toBe('Select row John')
            })

            it('are there again when <KeepAlive> shows the table again', async () => {
                const Page = {
                    components: { BTable },
                    props: { rows: Array },
                    template: `<b-table :data="rows" checkable :columns="[{ field: 'name' }]" />`,
                }
                const page = mount({
                    components: { Page },
                    data: () => ({ rows: [{ name: 'Jesse' }], isShown: true }),
                    template: `<keep-alive><Page v-if="isShown" :rows="rows" /></keep-alive>`,
                })
                const before = attributes(page)
                await page.setData({ isShown: false })
                await page.setData({ rows: [{ name: 'John' }] })
                await page.setData({ isShown: true })
                expect(names(page)[1]).toBe('Select row John')
                expect(attributes(page)).toEqual(before)
            })
        })
    })

    describe('Detailed rows', () => {
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'John' },
        ]
        const columns = [
            { label: 'ID', field: 'id' },
            { label: 'Name', field: 'name' },
        ]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: { columns, data, detailed: true, detailKey: 'id' },
            })
        })

        it('opens and closes a detail row via toggleDetails', () => {
            expect(wrapper.vm.isVisibleDetailRow(data[0])).toBe(false)

            wrapper.vm.toggleDetails(data[0])
            expect(wrapper.vm.isVisibleDetailRow(data[0])).toBe(true)
            expect(wrapper.emitted('details-open')![0]).toEqual([data[0]])
            expect(wrapper.emitted('update:openedDetailed')![0]).toEqual([[1]])

            wrapper.vm.toggleDetails(data[0])
            expect(wrapper.vm.isVisibleDetailRow(data[0])).toBe(false)
            expect(wrapper.emitted('details-close')![0]).toEqual([data[0]])
        })

        it('throws when openedDetailed is set without a detailKey', async () => {
            await wrapper.setProps({ openedDetailed: [data[0]], detailKey: '' })
            expect(() => wrapper.vm.checkPredefinedDetailedRows()).toThrow()
        })

        it('syncs visible detail rows from the openedDetailed prop', async () => {
            await wrapper.setProps({ openedDetailed: [2] })
            expect(wrapper.vm.isVisibleDetailRow(data[1])).toBe(true)
        })
    })

    describe('Keyboard (#4519)', () => {
        const data = [
            { id: 1, name: 'Bo' },
            { id: 2, name: 'Al' },
        ]
        const columns = [
            { label: 'ID', field: 'id' },
            { label: 'Name', field: 'name', sortable: true },
            { label: 'Age', field: 'age', sortable: true },
        ]
        const mountTable = (props = {}) => mount(BTable, { props: { columns, data, ...props } })
        const ariaSorts = (wrapper: VueWrapper) =>
            wrapper.findAll('thead tr:first-child th').map((th) => th.attributes('aria-sort'))

        it('sorts with Enter and Space on a sortable header', async () => {
            const wrapper = mountTable()
            const [id, name] = wrapper.findAll('th')
            expect(id.attributes('tabindex')).toBeUndefined()
            expect(name.attributes('tabindex')).toBe('0')
            expect(ariaSorts(wrapper)).toEqual([undefined, 'none', 'none'])

            await name.trigger('keydown', { key: 'Enter' })
            expect(ariaSorts(wrapper)).toEqual([undefined, 'ascending', 'none'])
            expect(wrapper.vm.visibleData.map(({ name }) => name)).toEqual(['Al', 'Bo'])

            const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
            name.element.dispatchEvent(space)
            await wrapper.vm.$nextTick()
            expect(ariaSorts(wrapper)).toEqual([undefined, 'descending', 'none'])
            // the page doesn't scroll
            expect(space.defaultPrevented).toBe(true)
        })

        it('has the order of each column with multiple sorting', async () => {
            const wrapper = mountTable({ sortMultiple: true })
            const [, name, age] = wrapper.findAll('th')
            await name.trigger('keydown', { key: 'Enter' })
            expect(ariaSorts(wrapper)).toEqual([undefined, 'ascending', 'none'])
            await age.trigger('keydown', { key: 'Enter' })
            await age.trigger('keydown', { key: 'Enter' })
            expect(ariaSorts(wrapper)).toEqual([undefined, 'ascending', 'descending'])
        })

        it('ignores keys of the content of a header', async () => {
            const wrapper = mount({
                components: { BTable, BTableColumn },
                data: () => ({ data }),
                template: `<b-table :data="data">
                    <b-table-column field="name" sortable>
                        <template #header><input></template>
                        <template #default="{ row }">{{ row.name }}</template>
                    </b-table-column>
                </b-table>`,
            })
            await wrapper.vm.$nextTick()
            await wrapper.get('th input').trigger('keydown', { key: 'Enter' })
            expect(ariaSorts(wrapper)).toEqual(['none'])
        })

        it('selects rows with the arrow keys from a header or a chevron', async () => {
            const wrapper = mountTable({ focusable: true, detailed: true, detailKey: 'id' })
            const selected = () => wrapper.emitted('update:selected')?.length ?? 0
            await wrapper.get('th[tabindex]').trigger('keydown', { key: 'ArrowDown' })
            expect(selected()).toBe(1)
            await wrapper
                .get(`${part('table.toggle-cell')} a`)
                .trigger('keydown', { key: 'ArrowDown' })
            expect(selected()).toBe(2)
            // the arrow keys scroll the page when the table isn't focusable
            await wrapper.setProps({ focusable: false })
            await wrapper.get('th[tabindex]').trigger('keydown', { key: 'ArrowDown' })
            expect(selected()).toBe(2)
        })

        it('leaves the arrow keys of inputs and nested tables alone', async () => {
            const wrapper = mount({
                components: { BTable, BTableColumn },
                data: () => ({ data, selected: null }),
                template: `<b-table v-model:selected="selected" :data="data" focusable>
                    <b-table-column field="name" sortable>
                        <template #header><input></template>
                        <template #default><table class="nested"><tr><th /></tr></table></template>
                    </b-table-column>
                </b-table>`,
            })
            await wrapper.vm.$nextTick()
            await wrapper.get('th input').trigger('keydown', { key: 'ArrowDown' })
            await wrapper.get('.nested th').trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.selected).toBeNull()
        })

        it('opens and closes the details of a row with Enter and Space', async () => {
            const wrapper = mountTable({ detailed: true, detailKey: 'id' })
            const control = wrapper.get(`${part('table.toggle-cell')} a`)
            expect(control.attributes()).toMatchObject({ tabindex: '0', 'aria-expanded': 'false' })
            await control.trigger('keydown', { key: 'Enter' })
            expect(control.attributes('aria-expanded')).toBe('true')
            expect(wrapper.emitted('details-open')).toEqual([[data[0]]])
            await control.trigger('keydown', { key: ' ' })
            expect(control.attributes('aria-expanded')).toBe('false')
        })
    })

    describe.each(['columns', '<b-table-column>'])('The sorted column with %s', (source) => {
        const mountTable = async (props = {}) => {
            const table = mount({
                components: { BTable, BTableColumn },
                data: () => ({
                    props: { data: [{ name: 'a', age: 1 }], ...props },
                    columns: ['name', 'age'].map((field) => ({
                        field,
                        label: field,
                        sortable: true,
                    })),
                }),
                template:
                    source === 'columns'
                        ? `<b-table v-bind="props" :columns="columns" />`
                        : `<b-table v-bind="props"><b-table-column v-for="c in columns" v-bind="c" /></b-table>`,
            })
            await table.vm.$nextTick()
            return table
        }
        const marked = (table: VueWrapper) =>
            table
                .findAll('th')
                .map((th) => [
                    th.classes(stateClass('table.header-cell', 'sorted')),
                    th.find(part('table.sort-icon', 'visible')).exists(),
                ])
        const nameIsSorted = [
            [true, true],
            [false, false],
        ]
        const ageIsSorted = [...nameIsSorted].reverse()

        it('is marked with default-sort', async () => {
            const table = await mountTable({ defaultSort: 'name' })
            expect(marked(table)).toEqual(nameIsSorted)
            expect(table.find('select').element.value).toBe('0')
        })

        it('is marked after clicks', async () => {
            const table = await mountTable()
            expect(marked(table)).toEqual([
                [false, false],
                [false, false],
            ])

            const [name, age] = table.findAll('th')
            await age.trigger('click')
            expect(marked(table)).toEqual(ageIsSorted)
            expect(table.find('select').element.value).toBe('1')
            expect(
                age.find(part('table.sort-icon')).classes(stateClass('table.sort-icon', 'desc')),
            ).toBe(false)

            await age.trigger('click')
            expect(marked(table)).toEqual(ageIsSorted)
            expect(
                age.find(part('table.sort-icon')).classes(stateClass('table.sort-icon', 'desc')),
            ).toBe(true)

            await name.trigger('click')
            expect(marked(table)).toEqual(nameIsSorted)
            expect(table.find('select').element.value).toBe('0')
        })

        it('stays marked and can be reversed when the list of columns is a new one', async () => {
            const table = await mountTable({ defaultSort: 'name' })
            await table.setData({ columns: [...table.vm.columns] })
            expect(marked(table)).toEqual(nameIsSorted)
            expect(table.find('select').element.value).toBe('0')

            await table.find('th').trigger('click')
            expect(table.find('th').attributes('aria-sort')).toBe('descending')
        })

        it('is marked when chosen on a phone', async () => {
            const table = await mountTable()
            await table.find('select').setValue(1)
            await table.vm.$nextTick()
            expect(table.find('select').element.value).toBe('1')
            expect(marked(table)).toEqual(ageIsSorted)
            expect(table.findComponent(BTable).emitted('sort')).toHaveLength(1)
        })
    })

    describe.each([false, true])(
        'The column chosen on a phone with sort-multiple and backend-sorting=%s',
        (backendSorting) => {
            const [id, name, age] = ['id', 'name', 'age'].map(
                (field) => ({ field, label: field, sortable: true }) as ITableColumn,
            )

            it.each([
                ['removed', [name, age], '0'],
                ['added', [age, id, name], '2'],
                ['reordered', [name, id], '0'],
            ])('keeps its order when others are %s', async (_, columns, index) => {
                const table = mount(BTable, {
                    props: { columns: [id, name], sortMultiple: true, backendSorting },
                })
                const select = table.find('select')
                await select.setValue(1)
                await table.setProps({ columns })
                await table.vm.$nextTick()

                expect(select.element.value).toBe(index)
                expect(table.vm.sortMultipleDataLocal.map(({ order }) => order)).toEqual(
                    backendSorting ? [] : ['asc'],
                )
                expect(table.emitted('sort')?.map(([field, order]) => [field, order])).toEqual(
                    backendSorting ? [['name', 'asc']] : undefined,
                )

                // choosing another column still sorts
                await select.setValue(index === '0' ? 1 : 0)
                expect(table.vm.sortMultipleDataLocal).toHaveLength(backendSorting ? 0 : 2)
                expect(table.emitted('sort') ?? []).toHaveLength(backendSorting ? 2 : 0)
            })
        },
    )

    describe('Draggable rows', () => {
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'John' },
        ]
        const columns = [
            { label: 'ID', field: 'id' },
            { label: 'Name', field: 'name' },
        ]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: { columns, data, draggable: true },
            })
        })

        it('emits drag events for the dragged row', async () => {
            const row = wrapper.findAll('tbody tr')[0]

            await row.trigger('dragstart')
            expect(wrapper.vm.isDraggingRow).toBe(true)
            expect(wrapper.emitted('dragstart')![0][0]).toMatchObject({ row: data[0], index: 0 })

            await row.trigger('dragover')
            expect(wrapper.emitted('dragover')![0][0]).toMatchObject({ row: data[0], index: 0 })

            await row.trigger('drop')
            expect(wrapper.emitted('drop')![0][0]).toMatchObject({ row: data[0], index: 0 })

            await row.trigger('dragleave')
            expect(wrapper.emitted('dragleave')![0][0]).toMatchObject({ row: data[0], index: 0 })

            await row.trigger('dragend')
            expect(wrapper.vm.isDraggingRow).toBe(false)
            expect(wrapper.emitted('dragend')![0][0]).toMatchObject({ row: data[0], index: 0 })
        })

        it('only starts touch-dragging a row that was just tapped', async () => {
            const row = wrapper.findAll('tbody tr')[0]

            await row.trigger('touchstart')
            expect(wrapper.vm.mayBeTouchDragging).toBe(false) // row was never tapped

            await row.trigger('click')
            await row.trigger('touchstart')
            expect(wrapper.vm.mayBeTouchDragging).toBe(true)
        })
    })

    describe('Draggable columns', () => {
        const data = [{ id: 1, name: 'Jesse' }]
        const columns = [
            { label: 'ID', field: 'id' },
            { label: 'Name', field: 'name' },
        ]

        beforeEach(() => {
            wrapper = shallowMount(BTable, {
                props: { columns, data, draggableColumn: true },
            })
        })

        it('emits drag events for the dragged column', async () => {
            const th = wrapper.findAll('thead th')[0]

            await th.trigger('dragstart')
            expect(wrapper.vm.isDraggingColumn).toBe(true)
            expect(wrapper.emitted('columndragstart')![0][0]).toMatchObject({ index: 0 })

            await th.trigger('dragover')
            expect(wrapper.emitted('columndragover')![0][0]).toMatchObject({ index: 0 })

            await th.trigger('drop')
            expect(wrapper.emitted('columndrop')![0][0]).toMatchObject({ index: 0 })

            await th.trigger('dragleave')
            expect(wrapper.emitted('columndragleave')![0][0]).toMatchObject({ index: 0 })

            await th.trigger('dragend')
            expect(wrapper.vm.isDraggingColumn).toBe(false)
            expect(wrapper.emitted('columndragend')![0][0]).toMatchObject({ index: 0 })
        })

        it('disables column dragging while a row drag is in progress', async () => {
            await wrapper.setProps({ draggable: true })
            const row = wrapper.findAll('tbody tr')[0]
            const th = wrapper.findAll('thead th')[0]

            await row.trigger('dragstart')
            expect(wrapper.vm.isDraggingRow).toBe(true)

            await th.trigger('dragstart')
            expect(wrapper.vm.isDraggingColumn).toBe(false)
            expect(wrapper.emitted('columndragstart')).toBeUndefined()
        })
    })

    it.each([
        [true, 1],
        [false, 0],
    ])('keeps the caption for screen readers with show-caption %s', (showCaption, visible) => {
        const table = mount(BTable, { props: { caption: 'Users', showCaption } })
        const caption = table.find('caption')

        expect(caption.text()).toBe('Users')
        expect(table.findAll(part('table.caption', 'visible'))).toHaveLength(visible)
        expect(caption.attributes('style')).toBeUndefined()
    })

    describe('with pagination-simple and pagination-size', () => {
        const mountPaginated = (props: BTableProps) =>
            mount(BTable, {
                props: { data: [{ id: 1 }], paginated: true, paginationPosition: 'both', ...props },
            })

        it('passes them to the pagination above and below', () => {
            const table = mountPaginated({ paginationSimple: true, paginationSize: 'is-small' })

            expect(table.props()).toMatchObject({
                paginationSimple: true,
                paginationSize: 'is-small',
            })
            expect(Object.keys(table.attributes())).toEqual(['class'])
            const paginations = table.findAllComponents(BPagination)
            expect(paginations).toHaveLength(2)
            for (const pagination of paginations) {
                expect(pagination.props()).toMatchObject({ simple: true, size: 'is-small' })
                expect(pagination.classes()).toEqual(
                    expect.arrayContaining([
                        stateClass('pagination', 'simple'),
                        stateClass('pagination', 'size:small'),
                    ]),
                )
            }
        })

        it('leaves the defaults of the pagination', () => {
            for (const pagination of mountPaginated({}).findAllComponents(BPagination)) {
                expect(pagination.props()).toMatchObject({ simple: false, size: undefined })
            }
        })
    })

    describe('with fallthrough attributes', () => {
        const data = [
            { id: 1, name: 'Jesse' },
            { id: 2, name: 'John' },
            { id: 3, name: 'Tina' },
            { id: 4, name: 'Anne' },
            { id: 5, name: 'Clarence' },
        ]
        const columns = [
            { label: 'ID', field: 'id' },
            { label: 'Name', field: 'name' },
        ]
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root <div> element if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BTable, {
                attrs,
                props: {
                    paginated: true,
                    paginationPosition: 'both',
                    columns,
                    data,
                },
            })

            const root = wrapper.find('div.b-table')
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const paginations = wrapper.findAllComponents(BTablePagination)
            // top
            expect(paginations[0].classes(attrs.class)).toBe(false)
            expect(paginations[0].attributes('style')).toBeUndefined()
            expect(paginations[0].attributes('id')).toBeUndefined()
            // bottom
            expect(paginations[1].classes(attrs.class)).toBe(false)
            expect(paginations[1].attributes('style')).toBeUndefined()
            expect(paginations[1].attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying <b-table-pagination> components if compatFallthrough is false', () => {
            const wrapper = shallowMount(BTable, {
                attrs,
                props: {
                    compatFallthrough: false,
                    paginated: true,
                    paginationPosition: 'both',
                    columns,
                    data,
                },
            })

            const root = wrapper.find('div.b-table')
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const paginations = wrapper.findAllComponents(BTablePagination)
            // top
            expect(paginations[0].classes(attrs.class)).toBe(true)
            expect(paginations[0].attributes('style')).toBe(attrs.style)
            expect(paginations[0].attributes('id')).toBe(attrs.id)
            // bottom
            expect(paginations[1].classes(attrs.class)).toBe(true)
            expect(paginations[1].attributes('style')).toBe(attrs.style)
            expect(paginations[1].attributes('id')).toBe(attrs.id)
        })
    })
})

describe('BTable with columns that the app builds again', () => {
    const mountSorted = async (fields: string[], props: Partial<BTableProps> = {}) => {
        const columns = () =>
            fields.map((field, i) => ({ field, label: `${field} ${i}`, sortable: true }))
        const table = mount(BTable, {
            props: { data: [{ a: 2, b: 1 }], columns: columns() as ITableColumn[], ...props },
        })
        await table.findAll('th')[0].trigger('click')
        await table.setProps({ columns: columns() as ITableColumn[] })
        return {
            sorted: table.findAll('th').map((th) => th.attributes('aria-sort')),
            chosen: table.find('select').element.selectedOptions[0]?.text,
            events: table.emitted('sort')?.length,
        }
    }

    it('still shows how it is sorted', async () => {
        expect(await mountSorted(['a', 'b'])).toEqual({
            sorted: ['ascending', 'none'],
            chosen: 'a 0',
            events: 1,
        })
    })

    it('still shows it with several columns', async () => {
        const { sorted, chosen } = await mountSorted(['a', 'b'], { sortMultiple: true })
        expect(sorted).toEqual(['ascending', 'none'])
        expect(chosen).toContain('a 0(1)')
    })

    it('does not guess between columns with the same field', async () => {
        expect((await mountSorted(['a', 'a'])).sorted).toEqual(['none', 'none'])
    })
})

describe('BTable touch listeners', () => {
    const columns = [
        { field: 'id', label: 'ID' },
        { field: 'name', label: 'Name' },
    ]
    const data = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }))

    type Registration = { tag: string; type: string; passive: boolean }
    let registrations: Registration[]

    beforeEach(() => {
        registrations = []
        const add = HTMLElement.prototype.addEventListener
        vi.spyOn(HTMLElement.prototype, 'addEventListener').mockImplementation(function (
            this: HTMLElement,
            type: string,
            listener: EventListenerOrEventListenerObject,
            options?: boolean | AddEventListenerOptions,
        ) {
            // ignore the listeners @vue/test-utils adds to its mount root
            if (type.startsWith('touch') && (this.tagName === 'TH' || this.tagName === 'TR')) {
                registrations.push({
                    tag: this.tagName,
                    type,
                    passive: typeof options === 'object' && !!options.passive,
                })
            }
            return add.call(this, type, listener, options)
        })
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    // Regression for #4099: every <th> and <tr> got non-passive touch listeners
    // even when the table isn't draggable
    it('adds no touch listeners when neither rows nor columns are draggable', () => {
        const wrapper = shallowMount(BTable, { props: { columns, data } })
        expect(registrations).toEqual([])
        wrapper.unmount()
    })

    it('adds row touch listeners, passive except touchstart, when draggable', () => {
        const wrapper = shallowMount(BTable, { props: { columns, data, draggable: true } })
        const rows = registrations.filter((r) => r.tag === 'TR')
        expect(rows.filter((r) => r.type === 'touchstart' && !r.passive)).toHaveLength(data.length)
        expect(rows.filter((r) => r.type === 'touchmove' && r.passive)).toHaveLength(data.length)
        expect(rows.filter((r) => r.type === 'touchend' && r.passive)).toHaveLength(data.length)
        expect(registrations.filter((r) => r.tag === 'TH')).toEqual([])
        wrapper.unmount()
    })

    it('adds column touch listeners, passive except touchstart, when draggable-column', () => {
        const wrapper = shallowMount(BTable, { props: { columns, data, draggableColumn: true } })
        const headers = registrations.filter((r) => r.tag === 'TH')
        expect(headers.filter((r) => r.type === 'touchstart' && !r.passive)).toHaveLength(
            columns.length,
        )
        expect(headers.filter((r) => r.type === 'touchmove' && r.passive)).toHaveLength(
            columns.length,
        )
        expect(headers.filter((r) => r.type === 'touchend' && r.passive)).toHaveLength(
            columns.length,
        )
        expect(registrations.filter((r) => r.tag === 'TR')).toEqual([])
        wrapper.unmount()
    })

    it('adds and removes row touch listeners when draggable is toggled', async () => {
        const wrapper = shallowMount(BTable, { props: { columns, data } })
        const removed: string[] = []
        const remove = HTMLElement.prototype.removeEventListener
        vi.spyOn(HTMLElement.prototype, 'removeEventListener').mockImplementation(function (
            this: HTMLElement,
            type: string,
            listener: EventListenerOrEventListenerObject,
            options?: boolean | EventListenerOptions,
        ) {
            if (type.startsWith('touch') && this.tagName === 'TR') removed.push(type)
            return remove.call(this, type, listener, options)
        })

        await wrapper.setProps({ draggable: true })
        expect(registrations.filter((r) => r.tag === 'TR')).toHaveLength(data.length * 4)

        await wrapper.setProps({ draggable: false })
        expect(removed).toHaveLength(data.length * 4)
        wrapper.unmount()
    })

    it("keeps a column's own touch handler from th-attrs when columns are draggable", async () => {
        const userTouchStart = vi.fn()
        const wrapper = shallowMount(BTable, {
            props: {
                data,
                draggableColumn: true,
                columns: [
                    { field: 'id', label: 'ID', thAttrs: () => ({ onTouchstart: userTouchStart }) },
                    { field: 'name', label: 'Name' },
                ],
            },
        })

        await wrapper.find('th').trigger('touchstart')
        expect(userTouchStart).toHaveBeenCalledTimes(1)
        wrapper.unmount()
    })

    describe('when sorting by several columns', () => {
        const mountSorted = async (data: object[], columns: object[], clicks: number[]) => {
            const table = mount(BTable, {
                props: { data, columns: columns as ITableColumn[], sortMultiple: true },
            })
            for (const index of clicks) {
                table.vm.sort(table.vm.newColumns[index])
                await table.vm.$nextTick()
            }
            return table
        }
        const names = (table: VueWrapper<InstanceType<typeof BTable>>) =>
            table.vm.visibleData.map((row) => row.name ?? '-')
        const nameColumn = { field: 'name', label: 'Name', sortable: true, searchable: true }

        it('should keep the rows, so dates and events still work', async () => {
            const data = [
                { id: 1, date: new Date(2024, 5, 1) },
                { id: 2, date: new Date(2023, 5, 1) },
            ]
            type Row = (typeof data)[0]
            const customSort = (a: Row, b: Row, isAsc: boolean) =>
                (a.date.getTime() - b.date.getTime()) * (isAsc ? 1 : -1)
            const table = await mountSorted(
                data,
                [{ field: 'date', label: 'Date', sortable: true, customSort }],
                [0, 0, 0],
            )

            await table.findAll('tbody tr')[0].trigger('click')
            expect(toRaw(table.emitted('click')![0][0])).toBe(data[1])
        })

        it.each([
            [1, ['apple', 'Banana', 'cherry', '-', '-']],
            [2, ['-', '-', 'cherry', 'Banana', 'apple']],
        ])('should sort like by one column after %i clicks', async (clicks, expected) => {
            const data = ['cherry', undefined, 'Banana', null, 'apple'].map((name) => ({ name }))
            const table = await mountSorted(data, [nameColumn], Array(clicks).fill(0))
            expect(names(table)).toEqual(expected)

            const one = mount(BTable, {
                props: {
                    data,
                    columns: [nameColumn],
                    defaultSort: ['name', clicks === 1 ? 'asc' : 'desc'],
                },
            })
            await one.vm.$nextTick()
            expect(names(one)).toEqual(expected)
        })

        it.each([
            [1, [1, 2, 3, NaN, NaN]],
            [2, [NaN, NaN, 3, 2, 1]],
        ])('should treat NaN as missing after %i clicks', async (clicks, expected) => {
            const data = [3, NaN, 1, NaN, 2].map((name) => ({ name }))
            const table = await mountSorted(data, [nameColumn], Array(clicks).fill(0))
            expect(names(table)).toEqual(expected)
        })

        it('should show rows added after the sorting is reset', async () => {
            const data = reactive([{ name: 'b' }, { name: 'a' }])
            const table = await mountSorted(data, [nameColumn], [0])
            table.vm.resetMultiSorting()
            data.push({ name: 'c' })
            await table.vm.$nextTick()
            expect(names(table)).toEqual(['b', 'a', 'c'])
        })

        it('should filter after the sorting is reset', async () => {
            const data = ['ab', 'b', 'aa'].map((name) => ({ name }))
            const table = await mountSorted(data, [nameColumn], [0])
            table.vm.resetMultiSorting()
            await table.find('thead input').setValue('a')
            expect(names(table)).toEqual(['ab', 'aa'])

            await table.find('thead input').setValue('')
            expect(names(table)).toEqual(['ab', 'b', 'aa'])
        })

        it('should stay sorted when the data changes', async () => {
            const table = await mountSorted([{ name: 'b' }, { name: 'a' }], [nameColumn], [0])
            await table.setProps({ data: [{ name: 'c' }, { name: 'b' }, { name: 'a' }] })
            expect(names(table)).toEqual(['a', 'b', 'c'])
        })

        it('should stay sorted by one column without the key for several', async () => {
            const table = mount(BTable, {
                props: {
                    data: [{ name: 'b' }, { name: 'a' }],
                    columns: [nameColumn] as ITableColumn[],
                    sortMultiple: true,
                    sortMultipleKey: 'shiftKey',
                    paginated: true,
                },
            })
            await table.findAll('th')[0].trigger('click')
            expect(names(table)).toEqual(['a', 'b'])

            await table.setProps({ data: [{ name: 'c' }, { name: 'b' }, { name: 'a' }] })
            expect(names(table)).toEqual(['a', 'b', 'c'])
            expect(table.vm.newDataTotal).toBe(3)
        })

        it('should stay sorted and filtered', async () => {
            const data = ['ab', 'b', 'aa'].map((name) => ({ name }))
            const table = await mountSorted(data, [nameColumn], [0])
            await table.setData({ filters: { name: 'a' } })
            expect(names(table)).toEqual(['aa', 'ab'])

            // without any sorting left, the filter still applies
            table.vm.removeSortingPriority(table.vm.newColumns[0])
            await table.vm.$nextTick()
            expect(names(table)).toEqual(['ab', 'aa'])
        })
    })
})

describe('BTable with data that changes in place', () => {
    const columns = [
        { field: 'name', label: 'Name', sortable: true, searchable: true },
    ] as ITableColumn[]
    const row = (name: string) => ({ name })
    const mountTable = async (props: Partial<BTableProps>) => {
        const data = reactive(['b', 'd', 'c'].map(row))
        const table = mount(BTable, { props: { data, columns, ...props } })
        await table.vm.$nextTick()
        return { data, table }
    }
    const names = (table: VueWrapper) => table.findAll('tbody tr').map((tr) => tr.text())
    type Mounted = Awaited<ReturnType<typeof mountTable>>

    it.each<[string, Partial<BTableProps>, (mounted: Mounted) => unknown]>([
        ['sorted by default', { defaultSort: 'name' }, () => {}],
        ['sorted by a click', {}, ({ table }) => table.find('th').trigger('click')],
        ['sorted by several columns', { sortMultiple: true, defaultSort: 'name' }, () => {}],
    ])('shows and sorts the rows of a table %s', async (_title, props, prepare) => {
        const mounted = await mountTable(props)
        const { data, table } = mounted
        await prepare(mounted)
        expect(names(table)).toEqual(['b', 'c', 'd'])

        data.push(row('a'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['a', 'b', 'c', 'd'])

        data.splice(0, 1)
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['a', 'c', 'd'])

        data[0] = row('e')
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['a', 'c', 'e'])
    })

    it('shows the first rows of a sorted table that was empty', async () => {
        const data = reactive<{ name: string }[]>([])
        const table = mount(BTable, { props: { data, columns, defaultSort: 'name' } })
        data.push(row('b'), row('a'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['a', 'b'])
    })

    it('shows them after the array was replaced once', async () => {
        const { table } = await mountTable({})
        const data = reactive([row('b')])
        await table.setProps({ data })
        data.push(row('a'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['b', 'a'])
    })

    it('filters them', async () => {
        const { data, table } = await mountTable({})
        await table.setData({ filters: { name: 'b' } })
        data.push(row('a'), row('bb'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['b', 'bb'])
    })

    it('counts them for the pages', async () => {
        const { data, table } = await mountTable({ paginated: true, perPage: 2 })
        data.push(row('a'), row('e'))
        await table.vm.$nextTick()
        expect(table.findComponent(BPagination).props('total')).toBe(5)

        // the last page is gone, as with a new array
        await table.setProps({ currentPage: 3 })
        expect(names(table)).toEqual(['e'])
        data.splice(4)
        await flushPromises()
        expect(names(table)).toEqual(['c', 'a'])
    })

    it.each([null, undefined])('shows rows again after %s', async (nothing) => {
        const { data, table } = await mountTable({ defaultSort: 'name' })

        await table.setProps({ data: nothing as never })
        expect(table.find(part('table.empty-row')).exists()).toBe(true)

        await table.setProps({ data })
        expect(names(table)).toEqual(['b', 'c', 'd'])
        data.push(row('a'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['a', 'b', 'c', 'd'])
    })

    it.each([
        ['', {}],
        [' with backend pagination', { paginated: true, backendPagination: true }],
    ])('shows the first rows after null%s', async (_title, props) => {
        const table = mount(BTable, { props: { data: null as never, columns, ...props } })
        const data = reactive([row('b')])
        await table.setProps({ data })
        data.push(row('a'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['b', 'a'])
    })

    it('shows no changes in an array that is not reactive', async () => {
        const data = shallowRef(['b', 'c'].map(row))
        const table = mount(BTable, { props: { data: data.value, columns, defaultSort: 'name' } })
        data.value.push(row('a'))
        await flushPromises()
        expect(names(table)).toEqual(['b', 'c'])
    })

    describe('and inputs', () => {
        const mountInputs = async (customRowKey?: string) => {
            const data = reactive(['b', 'd', 'f'].map((name, id) => ({ id, name })))
            const table = mount(
                {
                    components: { BTable, BTableColumn },
                    setup: () => ({ data, customRowKey }),
                    template: `<BTable :data="data" default-sort="name" :custom-row-key="customRowKey">
                        <BTableColumn field="name" label="Name" sortable v-slot="{ row, index }">
                            <input v-model="row.name" :data-index="index" />
                        </BTableColumn>
                    </BTable>`,
                },
                { attachTo: document.body },
            )
            onTestFinished(() => table.unmount())
            await flushPromises()
            const inputs = () => table.findAll('input').map((input) => input.element)
            const before = inputs()
            data.push({ id: 3, name: 'a' })
            await flushPromises()
            const after = inputs()
            expect(after.map((input) => input.value)).toEqual(['a', 'b', 'd', 'f'])
            expect(after.map((input) => input.dataset.index)).toEqual(['0', '1', '2', '3'])
            return after.map((input) => before.indexOf(input))
        }

        it('keeps the inputs of a row that moves with custom-row-key', async () => {
            expect(await mountInputs('id')).toEqual([-1, 0, 1, 2])
        })

        it('uses the inputs for the rows at the same place without it', async () => {
            expect(await mountInputs()).toEqual([0, 1, 2, -1])
        })
    })

    it('leaves the total and the order to the server', async () => {
        const { data, table } = await mountTable({
            paginated: true,
            backendPagination: true,
            backendSorting: true,
            total: 50,
            defaultSort: 'name',
        })
        data.push(row('a'))
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['b', 'd', 'c', 'a'])
        expect(table.findComponent(BPagination).props('total')).toBe(50)
    })

    it('keeps a row in its place while a field changes', async () => {
        const { data, table } = await mountTable({ defaultSort: 'name' })
        data[0].name = 'z'
        await table.vm.$nextTick()
        expect(names(table)).toEqual(['z', 'c', 'd'])
    })

    it('emits no sort event, whose listener may change the array', async () => {
        const { data, table } = await mountTable({})
        const onSort = vi.fn(() => void data.reverse())
        await table.setProps({ onSort } as object)
        await table.find('th').trigger('click')
        await flushPromises()
        expect(onSort).toHaveBeenCalledTimes(1)
        data.push(row('a'))
        await flushPromises()
        expect(onSort).toHaveBeenCalledTimes(1)
        expect(names(table)).toEqual(['a', 'b', 'c', 'd'])
    })
})

describe('BTable scrollable', () => {
    const mountTable = (scrollable: boolean) =>
        mount(BTable, {
            props: { scrollable, data: [{ a: 1 }], columns: [{ field: 'a', label: 'A' }] },
        })
    const wrapperOf = (table: ReturnType<typeof mountTable>) => table.find(part('table.wrapper'))

    it('only adds a class while the table fits', async () => {
        const table = mountTable(true)
        await table.vm.$nextTick()
        expect(wrapperOf(table).classes()).toContain(stateClass('table.wrapper', 'scrollable'))
        expect(Object.keys(wrapperOf(table).attributes())).toEqual(['class'])
        expect(wrapperOf(mountTable(false)).classes()).not.toContain(
            stateClass('table.wrapper', 'scrollable'),
        )
    })

    // Which tables need one is in `test-browser/table-scrollable.spec.ts`
    it('names its tab stop after the table', async () => {
        const table = mountTable(true)
        table.vm.$data._needsScrollStop = true
        await table.vm.$nextTick()
        expect(wrapperOf(table).attributes()).toMatchObject({
            tabindex: '0',
            role: 'group',
            'aria-label': 'Scrollable table',
        })
        await table.setProps({ caption: 'People' })
        expect(wrapperOf(table).attributes('aria-label')).toBe('People')
    })
})
