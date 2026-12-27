import { defineComponent, markRaw, nextTick, reactive, readonly } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import TableCheckableMixin from '@components/table/mixins/TableCheckableMixin'
import type { ModifierKeys } from '@components/table/types'

const noModifiers: ModifierKeys = { shiftKey: false, altKey: false, ctrlKey: false }
const shiftModifier: ModifierKeys = { shiftKey: true, altKey: false, ctrlKey: false }

// Minimal host providing the `visibleData` member that `TableCheckableMixin`
// reads from `Table.vue` (see `TableCheckableMixinHost` in types.ts).
const HostComponent = defineComponent({
    mixins: [TableCheckableMixin],
    props: {
        visibleData: {
            type: Array,
            default: () => [],
        },
    },
    template: '<div></div>',
})

describe('TableCheckableMixin', () => {
    const data = [
        { id: 1, name: 'Jesse' },
        { id: 2, name: 'John' },
        { id: 3, name: 'Tina' },
    ]
    let wrapper: VueWrapper<InstanceType<typeof HostComponent>>

    beforeEach(() => {
        wrapper = shallowMount(HostComponent, {
            props: { visibleData: data },
        })
    })

    it('checks and unchecks a single row', () => {
        wrapper.vm.checkRow(data[0], 0, noModifiers)
        expect(wrapper.vm.newCheckedRows).toEqual([data[0]])
        expect(wrapper.emitted('check')![0]).toEqual([[data[0]], data[0]])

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
        expect(wrapper.vm.isAllUncheckable).toBe(false)
    })

    it('is fully uncheckable when no row is checkable', async () => {
        await wrapper.setProps({ isRowCheckable: () => false })
        expect(wrapper.vm.isAllUncheckable).toBe(true)
        expect(wrapper.vm.isAllChecked).toBe(false)
    })

    it('syncs newCheckedRows when the checkedRows prop changes', async () => {
        await wrapper.setProps({ checkedRows: [data[1]] })
        expect(wrapper.vm.newCheckedRows).toEqual([data[1]])
    })

    describe('with many rows (#4760)', () => {
        /** How many rows `indexOf()` and `findIndex()` may look at while `action` runs. */
        const countSearched = async (action: () => unknown) => {
            let count = 0
            const spies = (['indexOf', 'findIndex'] as const).map((name) => {
                const search = Array.prototype[name] as (...args: unknown[]) => number
                return vi.spyOn(Array.prototype, name).mockImplementation(function (
                    this: unknown[],
                    ...args: unknown[]
                ) {
                    count += this.length
                    return search.apply(this, args)
                })
            })
            await action()
            spies.forEach((spy) => spy.mockRestore())
            return count
        }
        const mountMany = (props = {}) => {
            const rows = Array.from({ length: 300 }, (_, id) => ({ id }))
            return {
                rows,
                many: shallowMount(HostComponent, { props: { visibleData: rows, ...props } }),
            }
        }

        it('checks all rows, and finds them, without comparing each with each', async () => {
            const { rows, many } = mountMany()
            const count = await countSearched(() => {
                many.vm.checkAll()
                expect(rows.every((row) => many.vm.isRowChecked(row))).toBe(true)
                expect(many.vm.isAllChecked).toBe(true)
            })
            // each with each would be 90000
            expect(count).toBeLessThan(3000)
        })

        it('checks a range without comparing each with each', async () => {
            const { rows, many } = mountMany()
            const count = await countSearched(() => {
                many.vm.checkRow(rows[0], 0, noModifiers)
                many.vm.checkRow(rows[299], 299, shiftModifier)
            })
            expect(many.vm.newCheckedRows).toEqual(rows)
            expect(count).toBeLessThan(3000)
        })
    })

    it('compares with custom-is-checked, the checked row first', () => {
        const customIsChecked = vi.fn((a: { id: number }, b: { id: number }) => a.id === b.id)
        const host = shallowMount(HostComponent, {
            props: { visibleData: data, checkedRows: [{ id: 2 }], customIsChecked },
        })
        expect(host.vm.isRowChecked(data[1])).toBe(true)
        expect(customIsChecked).toHaveBeenCalledWith({ id: 2 }, data[1])
        host.vm.checkAll()
        expect(host.vm.newCheckedRows).toEqual(data)
        host.vm.checkAll()
        expect(host.vm.newCheckedRows).toEqual([])
    })

    it('moves rows that are checked already to the end, and keeps the array', async () => {
        const other = { id: 9, name: 'on another page' }
        const host = shallowMount(HostComponent, {
            props: { visibleData: reactive([...data]), checkedRows: [data[1], other] },
        })
        const checked = host.vm.newCheckedRows
        host.vm.checkAll()
        expect(host.vm.newCheckedRows).toEqual([other, ...data])
        host.vm.checkAll()
        expect(host.vm.newCheckedRows).toEqual([other])
        expect(host.vm.newCheckedRows).toBe(checked)
    })

    it('tells Vue about rows that checkAll removes', async () => {
        const changed = vi.fn()
        const host = shallowMount(HostComponent, {
            props: { visibleData: data, checkedRows: data },
        })
        host.vm.$watch(() => host.vm.newCheckedRows.length, changed)
        host.vm.checkAll()
        await nextTick()
        expect(changed).toHaveBeenCalledWith(0, 3, expect.anything())
        expect(host.vm.isAllChecked).toBe(false)
    })

    it('tells Vue which rows moved, without showing anything else to a sync watcher', async () => {
        const host = shallowMount(HostComponent, {
            props: { visibleData: data.slice(0, 2), checkedRows: data },
        })
        const checked = host.vm.newCheckedRows
        const first = vi.fn()
        const seen: unknown[] = []
        host.vm.$watch(() => checked[0], first)
        host.vm.$watch(
            () => [...checked],
            (rows: unknown[]) => seen.push(rows),
            { flush: 'sync' },
        )
        host.vm.checkAll()
        await nextTick()
        expect(first).toHaveBeenCalledTimes(1)
        expect(checked).toEqual([data[2]])
        expect(seen.length).toBeGreaterThan(0)
        for (const rows of seen) {
            expect(rows).not.toHaveLength(0)
            expect(rows).toContainEqual(data[2])
            expect(rows).not.toContain(undefined)
        }
    })

    it.each([
        ['frozen rows', () => Object.freeze(data.map((row) => Object.freeze({ ...row })))],
        ['a frozen array', () => Object.freeze(data.map((row) => ({ ...row })))],
    ])('unchecks a row with %s and v-model', async (_name, createRows) => {
        const visibleData = createRows() as typeof data
        const host = shallowMount(HostComponent, { props: { visibleData } })
        const click = async () => {
            host.vm.checkRow(visibleData[1], 1, noModifiers)
            await host.setProps({ checkedRows: reactive(host.vm.newCheckedRows) })
        }
        await click()
        expect(host.vm.newCheckedRows).toHaveLength(1)
        await click()
        expect(host.vm.newCheckedRows).toEqual([])
    })

    it.each([
        ['ascending', [0, 2]],
        ['descending', [2, 0]],
    ])('tells Vue which rows moved after removing in %s order', async (_name, order) => {
        const rows = [...data, { id: 4, name: 'Zoe' }]
        const host = shallowMount(HostComponent, {
            props: { visibleData: order.map((i) => rows[i]), checkedRows: rows },
        })
        const checked = host.vm.newCheckedRows
        const changed = [0, 1].map((i) => {
            const callback = vi.fn()
            host.vm.$watch(() => checked[i], callback)
            return callback
        })
        host.vm.checkAll()
        await nextTick()
        expect(checked).toEqual([rows[1], rows[3]])
        for (const callback of changed) expect(callback).toHaveBeenCalledTimes(1)
    })

    it.each([
        ['an array', [...data]],
        ['a reactive array', reactive([...data])],
    ])('does not change %s that an app sets as readonly', (_name, rows) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const host = shallowMount(HostComponent, { props: { visibleData: data } })
        host.vm.newCheckedRows = readonly(rows) as typeof rows
        host.vm.checkAll()
        expect(rows).toEqual(data)
        warn.mockRestore()
    })

    it('adds no row twice to an array that Vue does not follow', () => {
        const host = shallowMount(HostComponent, { props: { visibleData: data } })
        const rows = markRaw([] as typeof data)
        host.vm.newCheckedRows = rows
        expect(host.vm.isAllChecked).toBe(false)
        host.vm.checkAll()
        host.vm.checkAll()
        expect(rows).toEqual(data)
        host.vm.checkRow(data[0], 0, noModifiers)
        expect(rows).toEqual([data[1], data[2]])
    })

    it('removes rows that Vue has wrapped in a proxy', () => {
        const rows = reactive(data.map((row) => ({ ...row })))
        const host = shallowMount(HostComponent, {
            props: { visibleData: rows, checkedRows: rows },
        })
        host.vm.checkAll()
        expect(host.vm.newCheckedRows).toEqual([])
    })

    it('asks isRowCheckable with the rows that are checked by then', () => {
        let checked: unknown[] = []
        const host = shallowMount(HostComponent, {
            props: { visibleData: data, isRowCheckable: () => checked.length < 2 },
        })
        checked = host.vm.newCheckedRows
        host.vm.checkAll()
        expect(checked).toEqual([data[0], data[1]])
    })
})
