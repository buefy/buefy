import { beforeEach, describe, expect, it } from 'vitest'
import { markRaw } from 'vue'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTableMobileSort from '@components/table/TableMobileSort.vue'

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
})
