import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ExampleStage from './ExampleStage.vue'

/** How wide the example is. The box itself is 300 pixels wide. */
let exampleWidth: number
let resized: () => void
const disconnect = vi.fn()

beforeEach(() => {
    // jsdom has no layout
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => exampleWidth)
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe = vi.fn()
            disconnect = disconnect
            constructor(callback: () => void) {
                resized = callback
            }
        },
    )
})

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

async function resize(width: number) {
    exampleWidth = width
    resized()
    await Promise.resolve()
}

const mountStage = (props = {}, content = '<p>Example</p>') =>
    mount(ExampleStage, { props, slots: { default: content } })

describe('ExampleStage', () => {
    it('scrolls, says so and can be reached with Tab when the example is too wide', async () => {
        const wrapper = mountStage({ title: 'Async data' })
        await resize(500)

        const box = wrapper.get('.example-component')
        expect(box.classes()).toContain('is-wide')
        expect(box.attributes()).toMatchObject({
            tabindex: '0',
            role: 'group',
            'aria-label': 'Example, Async data',
        })
        expect(wrapper.text()).toContain('Scroll sideways')
    })

    it('does not scroll when the example fits, because that cuts off dropdowns', async () => {
        const wrapper = mountStage()
        await resize(500)
        await resize(300)

        expect(wrapper.get('.example-component').attributes()).toEqual({
            class: 'example-component',
        })
        expect(wrapper.text()).toBe('Example')
    })

    it('does not scroll because of an open dropdown', async () => {
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400)
        const wrapper = mountStage({}, '<div class="dropdown"><p class="dropdown-menu"></p></div>')
        await resize(500)
        expect(wrapper.get('.example-component').classes()).not.toContain('is-wide')
    })

    it('scrolls when a picker that is always open is too wide', async () => {
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400)
        const wrapper = mountStage(
            {},
            '<div class="dropdown is-inline"><p class="dropdown-menu"></p></div>',
        )
        await resize(500)
        expect(wrapper.get('.example-component').classes()).toContain('is-wide')
    })

    it('checks again when the font has loaded', async () => {
        const ready = Promise.resolve()
        Object.assign(document, { fonts: { ready } })
        exampleWidth = 500
        const wrapper = mountStage()
        await ready
        await wrapper.vm.$nextTick()
        expect(wrapper.get('.example-component').classes()).toContain('is-wide')
        Reflect.deleteProperty(document, 'fonts')
    })

    it('stops watching when the page closes', () => {
        mountStage().unmount()
        expect(disconnect).toHaveBeenCalled()
    })
})
