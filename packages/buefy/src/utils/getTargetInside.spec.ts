import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BDropdown from '@components/dropdown/Dropdown.vue'
import BTooltip from '@components/tooltip/Tooltip.vue'
import { getTargetInside } from './getTargetInside'

const click = (element: Element) =>
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))

describe('getTargetInside', () => {
    /** What the listener on the document gets for a click on `element`. */
    const clicked = (element: Element, elements: (Element | null | undefined)[]) => {
        let target: EventTarget | undefined
        const listener = (event: Event) => {
            target = getTargetInside(event, elements)
        }
        document.addEventListener('click', listener)
        click(element)
        document.removeEventListener('click', listener)
        return target
    }
    const add = (html: string) => {
        document.body.innerHTML = html
        return (selector: string) => document.querySelector(selector)!
    }

    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('finds the clicked element in any of the elements', () => {
        const find = add('<div id="a"><b></b></div><div id="c"></div><p></p>')
        const elements = [null, undefined, find('#a'), find('#c')]
        expect(clicked(find('b'), elements)).toBe(find('b'))
        expect(clicked(find('#c'), elements)).toBe(find('#c'))
        expect(clicked(find('p'), elements)).toBeUndefined()
    })

    it('finds what is around an element that its own click removes', () => {
        const find = add('<div id="a"><span><b></b></span></div>')
        const b = find('b')
        b.addEventListener('click', () => b.remove())
        expect(clicked(b, [find('#a')])).toBe(find('span'))
    })

    it('looks into a shadow root, but not into a closed one', () => {
        const find = add('<div></div>')
        for (const mode of ['open', 'closed'] as const) {
            const root = find('div').appendChild(document.createElement('p')).attachShadow({ mode })
            root.innerHTML = '<div><b></b></div>'
            const b = root.querySelector('b')!
            expect(clicked(b, [root.querySelector('div')])).toBe(mode === 'open' ? b : undefined)
        }
    })

    it('uses the target of an event without a path', () => {
        const find = add('<div><b></b></div><p></p>')
        const event = (target: unknown) => ({ target }) as Event
        expect(getTargetInside(event(find('b')), [find('div')])).toBe(find('b'))
        expect(getTargetInside(event(find('p')), [find('div')])).toBeUndefined()
        expect(getTargetInside(event(null), [find('div')])).toBeUndefined()
    })
})

describe('components that apps extend', () => {
    // the class decides instead of the place
    const isInWhiteList = (el: EventTarget | null) =>
        el instanceof Element && el.classList.contains('stay')
    const content = '<p class="stay">Stay</p><p class="leave">Leave</p>'

    it.each([
        [
            'dropdown',
            { extends: BDropdown, methods: { isInWhiteList } },
            `<extended ref="extended">${content}</extended>`,
        ],
        [
            'tooltip',
            { extends: BTooltip, methods: { isInWhiteList } },
            `<extended ref="extended" :auto-close="['outside']">
                <template #content>${content}</template>
            </extended>`,
        ],
    ])('lets isInWhiteList() of a %s decide', async (_name, Extended, template) => {
        const wrapper = mount(
            { components: { Extended }, template: `<div>${template}<i class="stay" /></div>` },
            { attachTo: document.body },
        )
        const extended = wrapper.vm.$refs.extended as { isActive: boolean }
        for (const [selector, isActive] of [
            ['p.stay', true],
            ['i.stay', true],
            ['p.leave', false],
        ] as const) {
            extended.isActive = true
            await nextTick()
            click(wrapper.find(selector).element)
            expect(extended.isActive).toBe(isActive)
        }
        wrapper.unmount()
    })

    it('keeps an autocomplete open with a click on what whiteList adds', async () => {
        const Extended = {
            extends: BAutocomplete,
            computed: {
                whiteList(): unknown[] {
                    const base = BAutocomplete.computed!.whiteList as (this: unknown) => unknown[]
                    return [...base.call(this), document.querySelector('i')]
                },
            },
        }
        const wrapper = mount(
            {
                components: { Extended },
                template: '<div><extended ref="extended" :data="[1]" /><i><b /></i><u /></div>',
            },
            { attachTo: document.body },
        )
        const extended = wrapper.vm.$refs.extended as { isActive: boolean }
        extended.isActive = true
        await nextTick()
        click(wrapper.find('i').element)
        expect(extended.isActive).toBe(true)
        click(wrapper.find('b').element)
        expect(extended.isActive).toBe(true)
        click(wrapper.find('u').element)
        expect(extended.isActive).toBe(false)
        wrapper.unmount()
    })
})
