import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import BDatepicker from '@components/datepicker/Datepicker.vue'
import BSlider from '@components/slider/Slider.vue'
import BTabItem from '@components/tabs/TabItem.vue'
import BTabs from '@components/tabs/Tabs.vue'
import BTree from '@components/tree/Tree.vue'

import { isMirrored } from './direction'
import { part } from '../../test-adapters/parts'

describe('isMirrored', () => {
    it('is false in a browser without the selector', () => {
        const element = document.createElement('div')
        vi.spyOn(element, 'matches').mockImplementation(() => {
            throw new DOMException('not a valid selector', 'SyntaxError')
        })
        expect(isMirrored(element)).toBe(false)
    })

    it('does not hide that it got no element', () => {
        // such as the `$el` of a component with a comment next to its root
        const text = document.createTextNode('') as unknown as Element
        expect(() => isMirrored(text)).toThrow(TypeError)
    })
})

describe('components in a right-to-left page', () => {
    let wrapper: VueWrapper
    let style: HTMLStyleElement

    beforeEach(() => {
        document.documentElement.dir = 'rtl'
        // jsdom doesn't get the `direction` from `dir`, as browsers do
        style = document.createElement('style')
        style.textContent = '[dir="rtl"] * { direction: rtl }'
        document.head.append(style)
    })

    afterEach(() => {
        wrapper.unmount()
        style.remove()
        document.documentElement.removeAttribute('dir')
    })

    const press = async (key: string) => {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
        await nextTick()
    }
    const focus = (selector: string) => wrapper.get<HTMLElement>(selector).element.focus()
    const focused = () => document.activeElement!.textContent!.trim()

    it('moves the thumb of a slider to the side of the arrow key', async () => {
        wrapper = mount(BSlider, { props: { modelValue: 50 }, attachTo: document.body })
        await nextTick()
        focus('.b-slider-thumb')

        await press('ArrowLeft')
        expect(wrapper.emitted('update:modelValue')).toEqual([[51]])
        await wrapper.setProps({ modelValue: 51 })
        await press('ArrowRight')
        expect(wrapper.emitted('update:modelValue')).toEqual([[51], [50]])
    })

    it('measures a click on a slider from the right', async () => {
        const slider = mount(BSlider, { props: { modelValue: 50 }, attachTo: document.body })
        wrapper = slider
        vi.spyOn(slider.vm.$refs.slider as HTMLElement, 'getBoundingClientRect').mockReturnValue({
            width: 100,
            left: 0,
            right: 100,
        } as DOMRect)
        await nextTick()

        await slider.trigger('click', { clientX: 30 })
        expect(slider.emitted('update:modelValue')).toEqual([[70]])
    })

    it('moves to the next tab with the left arrow', async () => {
        wrapper = mount(
            {
                components: { BTabs, BTabItem },
                template: `
                    <BTabs model-value="one">
                        <BTabItem value="one" label="One" />
                        <BTabItem value="two" label="Two" />
                        <BTabItem value="three" label="Three" />
                    </BTabs>`,
            },
            { attachTo: document.body },
        )
        // the tabs are registered after the first render
        await nextTick()
        focus('[role="tab"]')

        await press('ArrowLeft')
        expect(focused()).toBe('Two')
        await press('ArrowRight')
        expect(focused()).toBe('One')
    })

    it('opens a node of a tree with the left arrow and closes it with the right one', async () => {
        const data = [{ id: '1', label: 'Node', children: [{ id: '1-1', label: 'Child' }] }]
        wrapper = mount(BTree, { props: { data }, attachTo: document.body })
        focus('[role="treeitem"]')
        const expanded = () => document.activeElement!.getAttribute('aria-expanded')

        await press('ArrowLeft')
        expect(expanded()).toBe('true')
        await press('ArrowRight')
        expect(expanded()).toBe('false')
    })

    it('moves to the next month with the left arrow', async () => {
        wrapper = mount(BDatepicker, {
            props: {
                type: 'month',
                inline: true,
                locale: 'en-US',
                modelValue: new Date(2020, 3, 1),
            },
            attachTo: document.body,
        })
        focus(`${part('datepicker.body')} [role="button"]:not([tabindex="-1"])`)
        expect(focused()).toBe('April')

        await press('ArrowLeft')
        await nextTick()
        expect(focused()).toBe('May')
        await press('ArrowRight')
        await nextTick()
        expect(focused()).toBe('April')
    })
})
