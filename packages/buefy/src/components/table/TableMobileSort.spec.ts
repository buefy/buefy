import { beforeEach, describe, expect, it } from 'vitest'
import { markRaw } from 'vue'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTableMobileSort from '@components/table/TableMobileSort.vue'
import { part, stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BTableMobileSort>>

const DUMMY_COLUMN = {
    thAttrs: () => ({}),
    tdAttrs: () => ({}),
    getRootClasses: () => [],
    getRootStyle: () => undefined,
    $slots: {},
} as const

describe('BTableMobileSort', () => {
    beforeEach(() => {
        wrapper = shallowMount(BTableMobileSort)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTableMobileSort')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('showPlaceholder', () => {
        it('is true if there are no columns', () => {
            expect(wrapper.vm.showPlaceholder).toBeTruthy()
        })
    })

    it('set mobileSort value when currentSortColumn is changed', async () => {
        await wrapper.setProps({ currentSortColumn: DUMMY_COLUMN })
        expect(wrapper.vm.mobileSort).toEqual(wrapper.vm.currentSortColumn)
    })

    describe('when some columns are not sortable', () => {
        const [id, name, age] = ['id', 'name', 'age'].map((field) =>
            // like the component instances that BTable passes, these must not become reactive
            markRaw({ ...DUMMY_COLUMN, field, label: field, sortable: field !== 'id' }),
        )
        const fields = (wrapper: VueWrapper, event: string) =>
            wrapper.emitted<[{ field: string }]>()[event]?.map(([column]) => column.field)

        it('sorts by the chosen column', async () => {
            const wrapper = mount(BTableMobileSort, {
                props: { columns: [id, name, age], currentSortColumn: name },
            })
            const select = wrapper.find('select')
            expect(select.element.selectedOptions[0].text).toBe('name')

            await select.setValue(1)
            expect(fields(wrapper, 'sort')).toEqual(['age'])

            await wrapper.setProps({ currentSortColumn: age })
            expect(select.element.selectedOptions[0].text).toBe('age')

            await wrapper.setProps({ columns: [age, id, name] })
            expect(select.element.selectedOptions[0].text).toBe('age')
        })

        it('sorts by and removes the chosen one of multiple columns', async () => {
            const wrapper = mount(BTableMobileSort, {
                props: {
                    columns: [id, name, age],
                    sortMultiple: true,
                    sortMultipleData: [
                        { field: 'name', order: 'asc' },
                        { field: 'age', order: 'desc' },
                    ],
                },
            })
            const select = wrapper.find('select')

            await select.setValue(1)
            expect(fields(wrapper, 'sort')).toEqual(['age'])

            await wrapper.findAll('button')[1].trigger('click')
            expect(fields(wrapper, 'removePriority')).toEqual(['age'])
            expect(select.element.selectedOptions[0].text).toContain('name')
        })
    })

    it('emit sort event with mobileSort value when sort is called', () => {
        wrapper.vm.mobileSort = DUMMY_COLUMN
        wrapper.vm.sort()
        const valueEmitted = wrapper.emitted().sort[0]
        expect(valueEmitted).toContainEqual(wrapper.vm.mobileSort)
    })

    describe('with columns', () => {
        // like the component instances that BTable passes, these must not become reactive
        const column = (field: string) =>
            markRaw({
                ...DUMMY_COLUMN,
                field,
                label: field.toUpperCase(),
                sortable: true,
            })
        const [name, age, city] = ['name', 'age', 'city'].map(column)
        const columns = [name, age, city]

        const mountSort = (props: object) =>
            mount(BTableMobileSort, { props: { columns, ...props } })
        const sorted = (wrapper: ReturnType<typeof mountSort>) =>
            wrapper.emitted<[{ field: string }]>().sort?.map(([c]) => c.field)

        it('sorts by the chosen column', async () => {
            const wrapper = mountSort({ currentSortColumn: name })
            expect(wrapper.findAll('option').map((o) => o.text())).toEqual(['NAME', 'AGE', 'CITY'])

            await wrapper.find('select').setValue(1)

            expect(sorted(wrapper)).toEqual(['age'])
        })

        it('follows the current sort column without sorting again', async () => {
            const wrapper = mountSort({ currentSortColumn: name })

            await wrapper.setProps({ currentSortColumn: city })

            expect(wrapper.find('select').element.value).toBe('2')
            expect(sorted(wrapper)).toBeUndefined()
        })

        it('keeps the chosen column when the columns change', async () => {
            const wrapper = mountSort({ currentSortColumn: age })

            await wrapper.setProps({ columns: [city, name, age] })

            expect(wrapper.find('select').element.value).toBe('2')
            expect(sorted(wrapper)).toBeUndefined()
        })

        it.each([
            ['one column', {}],
            ['multiple columns', { sortMultiple: true, sortMultipleData: [] }],
        ])('shows the placeholder until a column is chosen: %s', async (_name, props) => {
            const wrapper = mountSort({ placeholder: 'Sort by', ...props })
            const { element } = wrapper.find('select')
            const shown = () => element.selectedOptions[0]?.text.trim()
            expect(shown()).toBe('Sort by')

            await wrapper.setProps({ columns: [city, name, age] })
            expect(shown()).toBe('Sort by')
            expect(sorted(wrapper)).toBeUndefined()

            await wrapper.find('select').setValue(1)
            expect(shown()).toBe('NAME')
            expect(sorted(wrapper)).toEqual(['name'])

            await wrapper.setProps({ columns: [city, age] })
            expect(shown()).toBe('Sort by')
        })

        it('reverses the order with the button', async () => {
            const wrapper = mountSort({ currentSortColumn: age, isAsc: true })
            expect(wrapper.find(part('table.mobile-sort-icon')).classes()).not.toContain(
                stateClass('table.mobile-sort-icon', 'desc'),
            )

            await wrapper.find('button').trigger('click')
            expect(sorted(wrapper)).toEqual(['age'])

            await wrapper.setProps({ isAsc: false })
            expect(wrapper.find(part('table.mobile-sort-icon')).classes()).toContain(
                stateClass('table.mobile-sort-icon', 'desc'),
            )
        })

        describe('sorting by multiple columns', () => {
            const mountMultiple = () =>
                mountSort({
                    sortMultiple: true,
                    sortMultipleData: [
                        { field: 'age', order: 'desc' },
                        { field: 'name', order: 'asc' },
                    ],
                })

            it('shows the priority and direction of each column', () => {
                const labels = mountMultiple()
                    .findAll('option')
                    .map((o) => o.text().replace(/\s+/g, ' '))

                expect(labels).toEqual(['NAME(2) ↑', 'AGE(1) ↓', 'CITY'])
            })

            it('shows the first sorted column, without sorting again', async () => {
                const wrapper = mountMultiple()
                const select = wrapper.find('select').element
                expect(select.value).toBe('1')

                // the table is sorted by other columns, for example with a header
                await wrapper.setProps({ sortMultipleData: [{ field: 'city', order: 'asc' }] })
                expect(select.value).toBe('2')

                await wrapper.setProps({ sortMultipleData: [] })
                expect(select.selectedIndex).toBe(-1)
                expect(sorted(wrapper)).toBeUndefined()
            })

            it('shows the sorted column when it is added later', async () => {
                const wrapper = mountMultiple()
                await wrapper.setProps({ columns: [city] })
                expect(wrapper.find('select').element.selectedIndex).toBe(-1)

                await wrapper.setProps({ columns: [city, name] })
                expect(wrapper.find('select').element.value).toBe('1')
                expect(sorted(wrapper)).toBeUndefined()
            })

            it('sorts by the chosen column and again with the button', async () => {
                const wrapper = mountMultiple()
                expect(wrapper.find(part('table.mobile-sort-icon')).classes()).toContain(
                    stateClass('table.mobile-sort-icon', 'desc'),
                )

                await wrapper.find('select').setValue(0)
                expect(sorted(wrapper)).toEqual(['name'])
                expect(wrapper.find(part('table.mobile-sort-icon')).classes()).not.toContain(
                    stateClass('table.mobile-sort-icon', 'desc'),
                )

                await wrapper.find('button').trigger('click')
                expect(sorted(wrapper)).toEqual(['name', 'name'])
            })

            it('has nothing to turn around or remove while no column is chosen', async () => {
                const wrapper = mountSort({
                    sortMultiple: true,
                    sortMultipleData: [{ field: 'hidden', order: 'asc' }],
                })
                const disabled = () => wrapper.findAll('button').map((b) => b.element.disabled)
                expect(disabled()).toEqual([true, true])

                await wrapper.find('select').setValue(1)
                expect(disabled()).toEqual([false, false])
            })

            it('selects a remaining column after removing one, without sorting', async () => {
                const wrapper = mountMultiple()

                await wrapper.findAll('button')[1].trigger('click')

                expect(wrapper.emitted<[{ field: string }]>().removePriority[0][0].field).toBe(
                    'age',
                )
                expect(wrapper.find('select').element.value).toBe('0')
                expect(sorted(wrapper)).toBeUndefined()
            })

            it('sorts after a column is removed while the columns change', async () => {
                const wrapper = mountMultiple()

                wrapper.findAll('button')[1].trigger('click')
                await wrapper.setProps({ columns: [city, age, name] })
                await wrapper.find('select').setValue(0)

                expect(sorted(wrapper)).toEqual(['city'])
            })

            it.each([
                ['change', () => [city, name, age]],
                ['are built again', () => ['city', 'name', 'age'].map(column)],
            ])('keeps the chosen column when the columns %s', async (_title, newColumns) => {
                const wrapper = mountMultiple()
                await wrapper.find('select').setValue(0)

                await wrapper.setProps({ columns: newColumns() })

                expect(wrapper.find('select').element.value).toBe('1')
                expect(sorted(wrapper)).toEqual(['name'])
            })
        })
    })
})
