import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished } from 'vitest'
import { defineComponent, reactive } from 'vue'

import BAutocomplete from '@components/autocomplete/Autocomplete.vue'

/*
 * jsdom doesn't move the cursor or add a line. These tests check whether the browser may do that:
 * whether the event was prevented.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const create = async (props: any = {}, slots = {}) => {
    const wrapper = mount(BAutocomplete, {
        attachTo: document.body,
        slots,
        props: { type: 'textarea', data: ['Angular', 'Vue'], openOnFocus: true, ...props },
    })
    onTestFinished(() => wrapper.unmount())
    const field = wrapper.get('input, textarea')
    /** Whether Buefy handled the key, instead of the browser. */
    const press = async (key: string, options: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent('keydown', { key, cancelable: true, ...options })
        field.element.dispatchEvent(event)
        await flushPromises()
        return event.defaultPrevented
    }
    const selected = () => wrapper.emitted('select')?.map(([option]) => option)
    await field.trigger('focus')
    await flushPromises()
    expect(wrapper.vm.isActive).toBe(true)
    return { wrapper, field, press, selected }
}

describe('BAutocomplete with a textarea', () => {
    it('adds a new line with Enter unless an item is highlighted', async () => {
        const { wrapper, press, selected } = await create()
        expect(await press('Enter')).toBe(false)
        expect(wrapper.vm.isActive).toBe(true)

        await press('ArrowDown')
        expect(await press('Enter', { shiftKey: true })).toBe(false)
        expect(selected()).toBeUndefined()

        expect(await press('Enter')).toBe(true)
        expect(selected()).toEqual(['Angular'])
        expect(await press('Enter')).toBe(false)
    })

    it('adds a new line with keep-first after Escape', async () => {
        const { press, selected } = await create({ keepFirst: true })
        expect(await press('Enter', { shiftKey: true })).toBe(false)
        await press('Escape')
        expect(await press('Enter')).toBe(false)
        expect(selected()).toBeUndefined()
    })

    it('adds a new line if Enter is no confirm key', async () => {
        const { press, selected } = await create({ confirmKeys: ['Tab'] })
        await press('ArrowDown')
        expect(await press('Enter')).toBe(false)
        expect(selected()).toBeUndefined()
        await press('Tab')
        expect(selected()).toEqual(['Angular'])
    })

    it('moves the cursor while the list is closed', async () => {
        const { wrapper, press } = await create()
        expect(await press('ArrowDown')).toBe(true)
        await press('Escape')
        expect(await press('ArrowDown')).toBe(false)
        expect(await press('ArrowUp')).toBe(false)
        expect(wrapper.vm.isActive).toBe(false)
    })

    it('moves the cursor if there is no item to go to', async () => {
        const { press } = await create({ data: [] }, { header: 'Header', empty: 'None' })
        expect(await press('ArrowDown')).toBe(false)
        expect(await press('ArrowUp')).toBe(false)
    })

    it('adds a new line in an emptied list', async () => {
        const data = reactive(['Angular', 'Vue'])
        const { press, selected } = await create({ data })
        await press('ArrowDown')
        data.splice(0)
        await flushPromises()
        expect(await press('Enter')).toBe(false)
        expect(selected()).toBeUndefined()
    })

    it.each([
        ['header', 'Up', { selectableHeader: true }],
        ['footer', 'Down', { selectableFooter: true }],
    ])('selects a %s', async (name, direction, props) => {
        const slots = { header: 'Header', footer: 'Footer' }
        const { wrapper, press } = await create({ ...props, data: [] }, slots)
        expect(await press('Enter')).toBe(false)
        expect(await press(`Arrow${direction}`)).toBe(true)
        expect(await press('Enter')).toBe(true)
        expect(wrapper.emitted(`select-${name}`)).toHaveLength(1)
    })

    it.each([{ isComposing: true }, { keyCode: 229 }])(
        'leaves keys to an input method: %o',
        async (options) => {
            const { wrapper, press, selected } = await create({ keepFirst: true })
            expect(await press('Enter', options)).toBe(false)
            expect(await press('ArrowDown', options)).toBe(false)
            expect(selected()).toBeUndefined()
            expect(wrapper.vm.hovered).toBe('Angular')
        },
    )
})

describe('BAutocomplete with another type', () => {
    it('keeps the cursor in place for a component with its own key methods', () => {
        const extended = defineComponent({
            extends: BAutocomplete,
            methods: { keydown() {}, keyArrows() {} },
        })
        const wrapper = mount(extended, { props: { data: ['Vue'] } })
        for (const key of ['ArrowUp', 'ArrowDown']) {
            const event = new KeyboardEvent('keydown', { key, cancelable: true })
            wrapper.get('input').element.dispatchEvent(event)
            expect(event.defaultPrevented).toBe(true)
        }
        wrapper.unmount()
    })

    it.each(['text', 'search'])('handles all these keys: %s', async (type) => {
        const { wrapper, press, selected } = await create({ type })
        expect(await press('Enter')).toBe(true)
        await press('Escape')
        expect(await press('Enter')).toBe(true)
        expect(await press('ArrowDown')).toBe(true)
        expect(wrapper.vm.isActive).toBe(true)
        expect(await press('ArrowDown')).toBe(true)
        expect(await press('Enter', { shiftKey: true, isComposing: true })).toBe(true)
        expect(selected()).toEqual(['Angular'])
    })
})
