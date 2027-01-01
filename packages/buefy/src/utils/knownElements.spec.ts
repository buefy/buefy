import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import { findClosest, getKnown, isKnown, trackElement } from './knownElements'

const Known = defineComponent({
    props: { tag: { type: String, default: 'div' } },
    created() {
        trackElement(this, { kind: 'item', isActive: () => this.tag === 'a' })
    },
    render() {
        return h(this.tag, [h('span')])
    },
})

describe('knownElements', () => {
    afterEach(() => {
        vi.unstubAllGlobals()
        vi.resetModules()
    })

    it('knows the element of a component, and only for its kind', () => {
        const { element } = mount(Known)
        expect(isKnown(element, 'item', '.own')).toBe(true)
        expect(isKnown(element, 'menu', '.own')).toBe(false)
        expect(element.outerHTML).toBe('<div><span></span></div>')
    })

    it('knows the element that an update puts in its place', async () => {
        const wrapper = mount(Known)
        await wrapper.setProps({ tag: 'a' })
        expect(getKnown(wrapper.element, 'item')?.isActive?.()).toBe(true)
    })

    it('also finds what an app has written itself', () => {
        const element = document.createElement('div')
        expect(isKnown(element, 'item', '.own')).toBe(false)
        element.className = 'own'
        expect(isKnown(element, 'item', '.own')).toBe(true)
        expect(getKnown(element, 'item')).toBeUndefined()
    })

    it('knows the elements of another copy of this module', async () => {
        const { element } = mount(Known)
        vi.resetModules()
        const copy = await import('./knownElements')
        expect(copy.isKnown).not.toBe(isKnown)
        expect(copy.isKnown(element, 'item', '.own')).toBe(true)
    })

    it('finds the closest element, which can be the first one', () => {
        const { element } = mount(Known)
        const isItem = (current: Element) => isKnown(current, 'item', '.own')
        expect(findClosest(element.firstElementChild, isItem)).toBe(element)
        expect(findClosest(element, isItem)).toBe(element)
        expect(findClosest(document.body, isItem)).toBeNull()
        expect(findClosest(undefined, isItem)).toBeNull()
    })

    it('does nothing once the document is gone', async () => {
        const wrapper = mount(Known)
        vi.stubGlobal('document', undefined)
        wrapper.vm.$forceUpdate()
        await expect(nextTick()).resolves.toBeUndefined()
    })
})
