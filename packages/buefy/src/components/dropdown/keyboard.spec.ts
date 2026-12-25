import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { h } from 'vue'
import BDropdown from '@components/dropdown/Dropdown.vue'
import BDropdownItem from '@components/dropdown/DropdownItem.vue'

enableAutoUnmount(afterEach)

describe('BDropdown with the keyboard', () => {
    let wrapper: VueWrapper
    const onClick = vi.fn()

    const mountDropdown = (
        props: Record<string, unknown> = {},
        itemProps: Record<string, unknown> = {},
        trigger = () => h('button', 'Open'),
    ) => {
        wrapper = mount(BDropdown, {
            attachTo: document.body,
            props,
            slots: {
                trigger,
                default: () => [
                    h(BDropdownItem, { value: 'a', onClick, ...itemProps }, () => [
                        'A',
                        h('input'),
                    ]),
                    h(BDropdownItem, { value: 'b' }, () => 'B'),
                ],
            },
        })
    }
    // `toggle` opens in a timeout
    const settle = async () => {
        vi.runAllTimers()
        await wrapper.vm.$nextTick()
    }
    const open = async () => {
        await wrapper.find('.dropdown-trigger').trigger('click')
        await settle()
        expect(wrapper.classes()).toContain('is-active')
    }
    const press = async (selector: string, key: string, init: KeyboardEventInit = {}) => {
        const el = wrapper.find<HTMLElement>(selector).element
        el.focus()
        const event = new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
            ...init,
        })
        el.dispatchEvent(event)
        await settle()
        return event
    }

    beforeEach(() => {
        vi.useFakeTimers()
        onClick.mockReset()
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    it.each(['Enter', ' '])(
        'selects the item, closes and focuses the trigger with "%s"',
        async (key) => {
            mountDropdown()
            await open()

            const event = await press('.dropdown-item', key)

            expect(event.defaultPrevented).toBe(true)
            expect(wrapper.emitted('update:modelValue')).toEqual([['a']])
            expect(onClick).toHaveBeenCalledTimes(1)
            expect(wrapper.classes()).not.toContain('is-active')
            expect(document.activeElement).toBe(wrapper.find('button').element)
        },
    )

    it('stays open on the item with multiple', async () => {
        mountDropdown({ multiple: true, modelValue: [] })
        await open()

        await press('.dropdown-item', ' ')

        expect(wrapper.emitted('update:modelValue')).toEqual([[['a']]])
        expect(wrapper.classes()).toContain('is-active')
        expect(document.activeElement).toBe(wrapper.find('.dropdown-item').element)
    })

    it('selects once while the key is held', async () => {
        mountDropdown({ multiple: true, modelValue: [] })
        await open()

        const event = await press('.dropdown-item', ' ', { repeat: true })

        expect(event.defaultPrevented).toBe(true)
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it.each([{ disabled: true }, { custom: true }])(
        'ignores an item with %o',
        async (itemProps) => {
            mountDropdown({}, itemProps)
            await open()

            const event = await press('.dropdown-item', ' ')

            expect(event.defaultPrevented).toBe(false)
            expect(wrapper.emitted('update:modelValue')).toBeUndefined()
            expect(wrapper.classes()).toContain('is-active')
        },
    )

    it('leaves the keys to a control inside the item', async () => {
        mountDropdown()
        await open()

        const event = await press('.dropdown-item input', ' ')

        expect(event.defaultPrevented).toBe(false)
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it("doesn't take the focus from where a listener put it", async () => {
        const other = document.body.appendChild(document.createElement('button'))
        onClick.mockImplementation(() => other.focus())
        mountDropdown()
        await open()

        await press('.dropdown-item', 'Enter')

        expect(document.activeElement).toBe(other)
        other.remove()
    })

    it("doesn't open again with the focus trigger", async () => {
        mountDropdown({ triggers: ['click', 'focus'] })
        await open()

        await press('.dropdown-item', 'Enter')

        expect(wrapper.classes()).not.toContain('is-active')
    })

    describe('on a trigger without a button', () => {
        const text = () => h('p', 'Open')

        it.each(['Enter', ' '])('opens and closes the menu with "%s"', async (key) => {
            mountDropdown({}, {}, text)

            const event = await press('.dropdown-trigger', key)
            expect(event.defaultPrevented).toBe(true)
            expect(wrapper.classes()).toContain('is-active')

            await press('.dropdown-trigger', key)
            expect(wrapper.classes()).not.toContain('is-active')
        })

        it('gets the focus back', async () => {
            mountDropdown({}, {}, text)
            await open()

            await press('.dropdown-item', 'Enter')

            expect(document.activeElement).toBe(wrapper.find('.dropdown-trigger').element)
        })

        it.each([{ disabled: true }, { triggers: ['contextmenu'] }])(
            "doesn't open with %o",
            async (props) => {
                mountDropdown(props, {}, text)

                await press('.dropdown-trigger', 'Enter')

                expect(wrapper.classes()).not.toContain('is-active')
            },
        )
    })

    it('leaves the keys to a button in the trigger', async () => {
        mountDropdown()

        const event = await press('button', 'Enter')

        expect(event.defaultPrevented).toBe(false)
        expect(wrapper.classes()).not.toContain('is-active')
    })
})
