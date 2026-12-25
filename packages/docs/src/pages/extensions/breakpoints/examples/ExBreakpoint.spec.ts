import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ExBreakpoint from './ExBreakpoint.vue'

describe('ExBreakpoint', () => {
    let width: number
    let listeners: (() => void)[]

    beforeEach(() => {
        listeners = []
        vi.stubGlobal('matchMedia', (query: string) => ({
            get matches() {
                return width >= Number(query.match(/\d+/)![0])
            },
            addEventListener: (_: string, listener: () => void) => listeners.push(listener),
            removeEventListener: (_: string, listener: () => void) =>
                listeners.splice(listeners.indexOf(listener), 1),
        }))
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it.each([
        [768, 'mobile'],
        [769, 'tablet'],
        [1024, 'desktop'],
        [1216, 'widescreen'],
        [1408, 'fullhd'],
    ])('at %ipx is %s', async (screenWidth, name) => {
        width = screenWidth
        const wrapper = mount(ExBreakpoint)
        await nextTick()

        expect(wrapper.find('b').text()).toBe(name)
    })

    it('follows the screen, and removes its listeners', async () => {
        width = 500
        const wrapper = mount(ExBreakpoint)
        width = 1100
        listeners.forEach((listener) => listener())
        await nextTick()

        expect(wrapper.find('b').text()).toBe('desktop')
        expect(listeners).toHaveLength(4)

        wrapper.unmount()
        expect(listeners).toHaveLength(0)
    })
})
