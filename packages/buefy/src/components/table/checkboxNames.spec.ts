import { nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'

import BTable from '@components/table/Table.vue'
import { nameCheckboxes, queueCheckboxName } from './checkboxNames'

const names = (wrapper: VueWrapper) =>
    wrapper.findAll('tbody input').map((input) => input.attributes('aria-label'))

describe('names of the checkboxes in tables', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    const people = ['Ada', 'Alan', 'Grace'].map((name) => ({ name }))
    const mountTables = () => {
        const data = ref(people)
        const wrapper = mount({
            components: { BTable },
            setup: () => ({ data, columns: [{ field: 'name' }] }),
            template: `<div>
                <b-table v-for="i in 2" :key="i" :data="data" :columns="columns" checkable />
            </div>`,
        })
        return { data, wrapper }
    }

    /** Which rows are read, by their text, and which names are written. */
    const watchSteps = () => {
        const steps: string[] = []
        const { getComputedStyle } = window
        vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
            if (element.localName === 'td') steps.push(`read ${element.textContent}`)
            return getComputedStyle(element)
        })
        const { setAttribute } = Element.prototype
        vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (
            this: Element,
            name,
            value,
        ) {
            if (name === 'aria-label') steps.push(`write ${value}`)
            setAttribute.call(this, name, value)
        })
        return steps
    }

    it('are read once for all rows of all tables, before any is written', async () => {
        const { data, wrapper } = mountTables()
        const steps = watchSteps()
        data.value = [...people].reverse()
        await nextTick()
        const inOrder = ['Grace', 'Alan', 'Ada']
        expect(steps).toEqual([
            ...[...inOrder, ...inOrder].map((name) => `read ${name}`),
            // the row in the middle keeps its name
            ...['Grace', 'Ada', 'Grace', 'Ada'].map((name) => `write Select row ${name}`),
        ])
        expect(names(wrapper)).toEqual([...inOrder, ...inOrder].map((name) => `Select row ${name}`))
    })

    it('are not read for rows that are gone', async () => {
        const { data, wrapper } = mountTables()
        const [table] = wrapper.findAllComponents({ name: 'BTableRow' })
        const steps = watchSteps()
        ;(table.vm as unknown as { queueName(): void }).queueName()
        wrapper.unmount()
        data.value = []
        await nextTick()
        expect(steps).toEqual([])
    })

    it('still come after an error', async () => {
        const readCheckboxName = vi.fn(() => undefined)
        queueCheckboxName({
            readCheckboxName: () => {
                throw new Error('broken')
            },
        })
        expect(nameCheckboxes).toThrow('broken')
        queueCheckboxName({ readCheckboxName })
        await nextTick()
        expect(readCheckboxName).toHaveBeenCalledOnce()
    })
})
