import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished } from 'vitest'

import BAutocomplete from '@components/autocomplete/Autocomplete.vue'

describe('BAutocomplete with a closed list', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const open = async (props: any = {}, slots = {}) => {
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            slots,
            props: { data: ['Angular', 'Vue'], openOnFocus: true, keepFirst: true, ...props },
        })
        onTestFinished(() => wrapper.unmount())
        const input = wrapper.get('input')
        const press = async (key: string) => {
            await input.trigger('keydown', { key })
            await flushPromises()
        }
        const clickOutside = async () => {
            await input.trigger('blur')
            document.body.click()
            await flushPromises()
        }
        // typing after a selection emits null
        const selected = () =>
            wrapper
                .emitted('select')
                ?.map(([option]) => option)
                .filter(Boolean)
        await input.trigger('focus')
        await flushPromises()
        expect(wrapper.vm.hovered).toBe('Angular')
        return { wrapper, input, press, clickOutside, selected }
    }

    it.each(['Enter', 'Tab', ','])('selects nothing with %s after Escape', async (key) => {
        const { press, selected } = await open({ confirmKeys: ['Enter', 'Tab', ','] })
        await press('Escape')
        await press(key)
        expect(selected()).toBeUndefined()
    })

    it.each(['Enter', 'Tab', ','])('still selects with %s while it is open', async (key) => {
        const { wrapper, press, selected } = await open({ confirmKeys: ['Enter', 'Tab', ','] })
        await press(key)
        expect(selected()).toEqual(['Angular'])
        expect(wrapper.vm.isActive).toBe(false)
    })

    it('selects nothing with a click outside after Escape', async () => {
        const { wrapper, press, clickOutside, selected } = await open({
            selectOnClickOutside: true,
        })
        await press('Escape')
        await clickOutside()
        expect(selected()).toBeUndefined()
        expect(wrapper.emitted('click-outside')).toHaveLength(1)
    })

    it('still selects with a click outside while it is open', async () => {
        const { clickOutside, selected } = await open({ selectOnClickOutside: true })
        await clickOutside()
        expect(selected()).toEqual(['Angular'])
    })

    it('selects nothing in a header or footer', async () => {
        const { wrapper, press } = await open(
            { selectableHeader: true, selectableFooter: true },
            { header: 'Header', footer: 'Footer' },
        )
        await press('Up')
        expect(wrapper.vm.headerHovered).toBe(true)
        await press('Escape')
        await press('Enter')
        expect(wrapper.emitted('select-header')).toBeUndefined()
        await press('Down') // opens it again
        await press('Enter')
        expect(wrapper.emitted('select-header')).toHaveLength(1)
    })

    it('selects again after arrow keys or typing open it', async () => {
        const { input, press, selected } = await open({ clearOnSelect: true })
        await press('Escape')
        await press('Down')
        await press('Enter')
        expect(selected()).toEqual(['Angular'])

        await input.setValue('u')
        await press('Down')
        await press('Escape')
        await input.setValue('ue')
        await press('Enter')
        expect(selected()).toEqual(['Angular', 'Angular'])
    })

    it('keeps the highlighted item when infinite scroll adds others', async () => {
        const { wrapper, press } = await open({ checkInfiniteScroll: true })
        await press('Down')
        await wrapper.setProps({ data: ['Angular', 'Vue', 'React'] })
        await flushPromises()
        expect(wrapper.vm.hovered).toBe('Vue')
        await wrapper.setProps({ data: ['React', 'Vue'] })
        await flushPromises()
        expect(wrapper.vm.hovered).toBe('React')
    })
})
