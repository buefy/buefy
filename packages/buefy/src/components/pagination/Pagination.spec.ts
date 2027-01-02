import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BPagination from '@components/pagination/Pagination.vue'
import BTable from '@components/table/Table.vue'
import config, { setOptions } from '@utils/config'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BPagination>>

describe('BPagination', () => {
    beforeEach(() => {
        wrapper = shallowMount(BPagination)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BPagination')
    })

    it('render correctly', () => {
        wrapper = shallowMount(BPagination, {
            global: {
                stubs: {
                    // to test if <b-icon>s are inserted
                    'b-pagination-button': false,
                },
            },
        })
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('returns 1 for default firstItem', () => {
        expect(wrapper.vm.firstItem).toEqual(1)
    })

    it('returns firstItem accordingly', async () => {
        await wrapper.setProps({ modelValue: 0 })
        expect(wrapper.vm.firstItem).toEqual(0)

        await wrapper.setProps({ modelValue: 5 })
        const expected = +wrapper.vm.modelValue * +wrapper.vm.perPage - +wrapper.vm.perPage + 1
        expect(wrapper.vm.firstItem).toEqual(expected)
    })

    it('should emit change with value of 1 when calling first', async () => {
        await wrapper.setProps({ modelValue: 1 })
        wrapper.vm.first()

        await wrapper.setProps({ modelValue: 5 })
        wrapper.vm.first()
        expect(wrapper.emitted().change[0]).toContainEqual(1)
        expect(wrapper.emitted()['update:modelValue'][0]).toContainEqual(1)
    })

    it('should emit change with value of pageCount when calling last', async () => {
        const event = {
            target: {
                focus: vi.fn(),
            },
        }

        await wrapper.setProps({ modelValue: 5 })
        wrapper.vm.last(event as unknown as Event)
        expect(wrapper.emitted().change[0]).toContainEqual(wrapper.vm.pageCount)
        expect(wrapper.emitted()['update:modelValue'][0]).toContainEqual(wrapper.vm.pageCount)

        await wrapper.vm.$nextTick()
        expect(event.target.focus).toHaveBeenCalled()
    })

    it('should emit change when calling prev', async () => {
        await wrapper.setProps({ modelValue: 5 })
        wrapper.vm.prev()
        expect(wrapper.emitted().change[0]).toContainEqual(4)
        expect(wrapper.emitted()['update:modelValue'][0]).toContainEqual(4)
    })

    it('should emit change when calling next', async () => {
        await wrapper.setProps({ total: 100, modelValue: 2 })
        wrapper.vm.next()
        expect(wrapper.emitted().change[0]).toContainEqual(3)
        expect(wrapper.emitted()['update:modelValue'][0]).toContainEqual(3)
    })

    it('set current to last if page count is smaller than current', async () => {
        wrapper.vm.last = vi.fn()
        await wrapper.setProps({ total: 100, modelValue: 3 })
        await wrapper.setProps({ total: 40 })
        expect(wrapper.vm.last).toHaveBeenCalled()
    })

    it('return no pages in range when simple', async () => {
        await wrapper.setProps({ simple: true })
        expect(wrapper.vm.pagesInRange).toBeUndefined()
    })
})

describe('BPagination debounced page input (#4404)', () => {
    it('drops a pending page change on unmount', () => {
        vi.useFakeTimers()
        try {
            const pagination = shallowMount(BPagination, {
                props: { total: 100, perPage: 10, debouncePageInput: 500 },
            })
            pagination.vm.handleOnInputDebounce({ target: { value: '3' } } as unknown as Event)
            pagination.unmount()

            expect(vi.getTimerCount()).toBe(0)
        } finally {
            vi.useRealTimers()
        }
    })
})

describe('BPagination debounce-page-input change', () => {
    it('applies a pending page change when the delay changes', async () => {
        vi.useFakeTimers()
        try {
            const pagination = shallowMount(BPagination, {
                props: { total: 100, perPage: 10, debouncePageInput: 500 },
            })
            pagination.vm.handleOnInputValue({
                target: { value: '3', focus: vi.fn() },
            } as unknown as Event)
            await pagination.setProps({ debouncePageInput: 0 })

            expect(pagination.emitted('update:modelValue')).toEqual([[3]])
            pagination.unmount()
        } finally {
            vi.useRealTimers()
        }
    })

    describe('accessible names', () => {
        const previous = part('pagination.button', 'direction:previous')
        const next = part('pagination.button', 'direction:next')
        const names = (root: VueWrapper) =>
            ['nav', previous, next].map((selector) => root.find(selector).attributes('aria-label'))
        const defaults = { ...config }

        const setGlobalLabels = () =>
            setOptions(
                Object.assign(config, {
                    defaultPaginationAriaLabel: 'Seiten',
                    defaultPaginationAriaNextLabel: 'Weiter',
                    defaultPaginationAriaPreviousLabel: 'Zurück',
                }),
            )

        afterEach(() => {
            setOptions(Object.assign(config, defaults))
        })

        it('are English by default', () => {
            expect(names(mount(BPagination))).toEqual(['Pagination', 'Previous page', 'Next page'])
        })

        it('come from the global config', () => {
            setGlobalLabels()
            expect(names(mount(BPagination))).toEqual(['Seiten', 'Zurück', 'Weiter'])
        })

        it('can be changed for one pagination', () => {
            setGlobalLabels()
            const attrs = {
                'aria-label': 'Orders',
                'aria-next-label': 'Newer',
                'aria-previous-label': 'Older',
            }
            expect(names(mount(BPagination, { attrs }))).toEqual(['Orders', 'Older', 'Newer'])
        })

        it('reach the pagination of a table', () => {
            setGlobalLabels()
            const attrs = { paginated: true, 'pagination-position': 'both' }
            expect(names(mount(BTable, { attrs }))).toEqual(['Seiten', 'Zurück', 'Weiter'])

            const table = mount(BTable, { attrs: { ...attrs, 'aria-pagination-label': 'Orders' } })
            const labels = table
                .findAll(part('pagination'))
                .map((nav) => nav.attributes('aria-label'))
            expect(labels).toEqual(['Orders', 'Orders'])
        })
    })

    describe('with a string as `modelValue`', () => {
        it('should mark the current page', () => {
            const pagination = mount(BPagination, {
                props: {
                    total: 100,
                    modelValue: '2',
                    ariaPageLabel: 'Page',
                    ariaCurrentLabel: 'Current',
                },
            })
            const current = pagination.findAll(part('pagination.button', 'selected'))
            expect(current.map((page) => page.text())).toEqual(['2'])
            expect(current[0].attributes('aria-label')).toBe('Current, Page 2.')
        })

        it('should not emit when the current page is clicked', async () => {
            const pagination = mount(BPagination, { props: { total: 100, modelValue: '1' } })
            pagination.vm.first()
            expect(pagination.emitted('change')).toBeUndefined()
        })
    })

    // the numbers of an address, such as `?page=99999999999999999&per_page=0`
    it.each([
        ['99999999999999999', '0'],
        [Infinity, 0],
    ])('should end with page %s and %s per page', (modelValue, perPage) => {
        const pagination = mount(BPagination, { props: { total: 100, modelValue, perPage } })
        expect(pagination.vm.pagesInRange!.length).toBeLessThan(4)
    })
})
