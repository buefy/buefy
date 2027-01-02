import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { h } from 'vue'
import BDropdown from '@components/dropdown/Dropdown.vue'
import BDropdownItem from '@components/dropdown/DropdownItem.vue'
import { part, stateClass } from '../../../test-adapters/parts'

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
        await wrapper.find(part('dropdown.trigger')).trigger('click')
        await settle()
        expect(wrapper.classes()).toContain(stateClass('dropdown', 'open'))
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

            const event = await press(part('dropdown.item'), key)

            expect(event.defaultPrevented).toBe(true)
            expect(wrapper.emitted('update:modelValue')).toEqual([['a']])
            expect(onClick).toHaveBeenCalledTimes(1)
            expect(wrapper.classes()).not.toContain(stateClass('dropdown', 'open'))
            expect(document.activeElement).toBe(wrapper.find('button').element)
        },
    )

    it('stays open on the item with multiple', async () => {
        mountDropdown({ multiple: true, modelValue: [] })
        await open()

        await press(part('dropdown.item'), ' ')

        expect(wrapper.emitted('update:modelValue')).toEqual([[['a']]])
        expect(wrapper.classes()).toContain(stateClass('dropdown', 'open'))
        expect(document.activeElement).toBe(wrapper.find(part('dropdown.item')).element)
    })

    it('selects once while the key is held', async () => {
        mountDropdown({ multiple: true, modelValue: [] })
        await open()

        const event = await press(part('dropdown.item'), ' ', { repeat: true })

        expect(event.defaultPrevented).toBe(true)
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it.each([{ disabled: true }, { custom: true }])(
        'ignores an item with %o',
        async (itemProps) => {
            mountDropdown({}, itemProps)
            await open()

            const event = await press(part('dropdown.item'), ' ')

            expect(event.defaultPrevented).toBe(false)
            expect(wrapper.emitted('update:modelValue')).toBeUndefined()
            expect(wrapper.classes()).toContain(stateClass('dropdown', 'open'))
        },
    )

    it('leaves the keys to a control inside the item', async () => {
        mountDropdown()
        await open()

        const event = await press(`${part('dropdown.item')} input`, ' ')

        expect(event.defaultPrevented).toBe(false)
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it("doesn't take the focus from where a listener put it", async () => {
        const other = document.body.appendChild(document.createElement('button'))
        onClick.mockImplementation(() => other.focus())
        mountDropdown()
        await open()

        await press(part('dropdown.item'), 'Enter')

        expect(document.activeElement).toBe(other)
        other.remove()
    })

    it("doesn't open again with the focus trigger", async () => {
        mountDropdown({ triggers: ['click', 'focus'] })
        await open()

        await press(part('dropdown.item'), 'Enter')

        expect(wrapper.classes()).not.toContain(stateClass('dropdown', 'open'))
    })

    describe('on a trigger without a button', () => {
        const text = () => h('p', 'Open')

        it.each(['Enter', ' '])('opens and closes the menu with "%s"', async (key) => {
            mountDropdown({}, {}, text)

            const event = await press(part('dropdown.trigger'), key)
            expect(event.defaultPrevented).toBe(true)
            expect(wrapper.classes()).toContain(stateClass('dropdown', 'open'))

            await press(part('dropdown.trigger'), key)
            expect(wrapper.classes()).not.toContain(stateClass('dropdown', 'open'))
        })

        it('gets the focus back', async () => {
            mountDropdown({}, {}, text)
            await open()

            await press(part('dropdown.item'), 'Enter')

            expect(document.activeElement).toBe(wrapper.find(part('dropdown.trigger')).element)
        })

        it.each([{ disabled: true }, { triggers: ['contextmenu'] }])(
            "doesn't open with %o",
            async (props) => {
                mountDropdown(props, {}, text)

                await press(part('dropdown.trigger'), 'Enter')

                expect(wrapper.classes()).not.toContain(stateClass('dropdown', 'open'))
            },
        )
    })

    describe('with the hover trigger', () => {
        const text = () => h('p', 'Open')
        const vm = () => wrapper.vm as InstanceType<typeof BDropdown>
        const isOpen = () => vm().isOpen
        const release = async (key: string) => {
            document.activeElement!.dispatchEvent(
                new KeyboardEvent('keyup', { key, bubbles: true }),
            )
            await settle()
        }
        /** The browser clicks on a button with Enter and Space, and jsdom doesn't. */
        const click = async (detail: number) => {
            wrapper
                .find('button')
                .element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }))
            await settle()
        }

        it.each(['Enter', ' '])('opens and closes the menu with "%s"', async (key) => {
            mountDropdown({ triggers: ['hover'] }, {}, text)
            for (const expected of [true, false]) {
                const event = await press(part('dropdown.trigger'), key)
                expect(event.defaultPrevented).toBe(true)
                await press(part('dropdown.trigger'), key, { repeat: true })
                expect(isOpen()).toBe(!expected)
                await release('Tab') // of the press before
                expect(isOpen()).toBe(!expected)
                await release(key)
                expect(isOpen()).toBe(expected)
            }
            expect(wrapper.emitted('active-change')).toEqual([[true], [false]])
        })

        it.each([[['hover']], [['hover', 'click']]])(
            'opens with a click of the keyboard, but not of the mouse, with %o',
            async (triggers) => {
                mountDropdown({ triggers })
                await click(1)
                expect(isOpen()).toBe(false)
                await click(0)
                expect(isOpen()).toBe(true)
                await click(0)
                expect(isOpen()).toBe(false)
            },
        )

        it('leaves a key alone that does not click', async () => {
            // for example in a text field, or if the app calls `preventDefault()`
            mountDropdown({ triggers: ['hover'] })
            await press('button', 'Enter')
            await release('Enter')
            expect(isOpen()).toBe(false)
        })

        it('closes a menu that the mouse opened', async () => {
            mountDropdown({ triggers: ['hover'] })
            await wrapper.find(part('dropdown.trigger')).trigger('mouseenter')
            await click(1)
            expect(isOpen()).toBe(true)
            await click(0)
            expect(isOpen()).toBe(false)
            expect(wrapper.emitted('active-change')).toEqual([[true], [false]])
        })

        it('stays open when the mouse passes by', async () => {
            mountDropdown({ triggers: ['hover'] })
            await click(0)
            await wrapper.find(part('dropdown.trigger')).trigger('mouseenter')
            await wrapper.trigger('mouseleave')
            expect(isOpen()).toBe(true)
            expect(wrapper.emitted('active-change')).toEqual([[true]])
        })

        it('does nothing while it is disabled', async () => {
            mountDropdown({ triggers: ['hover'], disabled: true })
            await click(0)
            expect(isOpen()).toBe(false)
        })

        it('opens with the mouse after it was disabled while a key opened it', async () => {
            mountDropdown({ triggers: ['hover'] })
            wrapper.find('button').element.click() // it opens in a timeout
            await wrapper.setProps({ disabled: true })
            await settle()
            await wrapper.setProps({ disabled: false })
            expect(isOpen()).toBe(false)
            await wrapper.find(part('dropdown.trigger')).trigger('mouseenter')
            expect(isOpen()).toBe(true)
        })

        it.each([true, false])('keeps what the app sets during the press: %s', async (isActive) => {
            mountDropdown({ triggers: ['hover'] }, {}, text)
            vm().isActive = !isActive
            await settle()
            await press(part('dropdown.trigger'), 'Enter')
            vm().isActive = isActive
            await release('Enter')
            expect(isOpen()).toBe(isActive)
        })

        it('stays closed if Escape closes it during the press', async () => {
            mountDropdown({ triggers: ['hover'] }, {}, text)
            vm().toggle()
            await settle()
            await press(part('dropdown.trigger'), 'Enter')
            await release('Escape')
            expect(isOpen()).toBe(false)
            await release('Enter')
            expect(isOpen()).toBe(false)
        })

        describe('if the keyup never arrives', () => {
            it('ends the press when the key goes down again elsewhere', async () => {
                mountDropdown({ triggers: ['hover'] }, {}, text)
                await press(part('dropdown.trigger'), 'Enter')
                await press(`${part('dropdown.item')} input`, 'Enter', { repeat: true })
                await press(`${part('dropdown.item')} input`, 'Enter')
                await release('Enter')
                expect(isOpen()).toBe(false)
            })

            it('ends the press when the window loses the focus', async () => {
                mountDropdown({ triggers: ['hover'] }, {}, text)
                await press(part('dropdown.trigger'), 'Enter')
                window.dispatchEvent(new Event('blur'))
                await settle()
                expect(isOpen()).toBe(true)
                await release('Enter')
                expect(isOpen()).toBe(true)
            })

            it('leaves later calls and presses alone', async () => {
                mountDropdown({ triggers: ['hover'] }, {}, text)
                await press(part('dropdown.trigger'), 'Enter')
                for (const expected of [true, false]) {
                    vm().toggle()
                    await settle()
                    expect(isOpen()).toBe(expected)
                }
                await press(part('dropdown.trigger'), ' ')
                await release(' ')
                expect(isOpen()).toBe(true)
            })

            it('removes its listeners with the component', async () => {
                const active = new Set<unknown>()
                for (const target of [document, window]) {
                    const { addEventListener, removeEventListener } = target
                    vi.spyOn(target, 'addEventListener').mockImplementation((type, fn, options) => {
                        active.add(fn)
                        addEventListener.call(target, type, fn!, options)
                    })
                    vi.spyOn(target, 'removeEventListener').mockImplementation(
                        (type, fn, options) => {
                            active.delete(fn)
                            removeEventListener.call(target, type, fn!, options)
                        },
                    )
                }
                mountDropdown({ triggers: ['hover'] }, {}, text)
                const before = active.size
                await press(part('dropdown.trigger'), 'Enter')
                // one for the next `keydown`, and one for the `keyup` and the `blur`
                expect(active.size).toBe(before + 2)
                wrapper.unmount()
                expect(active.size).toBe(0)
                vi.restoreAllMocks()
            })
        })

        it('still toggles once with a tap', async () => {
            mountDropdown({ triggers: ['hover'] })
            const trigger = wrapper.find(part('dropdown.trigger'))
            for (const expected of [true, false]) {
                await trigger.trigger('touchstart')
                await trigger.trigger('touchend')
                await settle()
                expect(isOpen()).toBe(expected)
            }
        })
    })

    it('leaves the keys to a button in the trigger', async () => {
        mountDropdown()

        const event = await press('button', 'Enter')

        expect(event.defaultPrevented).toBe(false)
        expect(wrapper.classes()).not.toContain(stateClass('dropdown', 'open'))
    })
})
