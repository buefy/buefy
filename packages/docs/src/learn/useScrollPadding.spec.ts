import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'

import { useScrollPadding } from './useScrollPadding'

let resize: () => void
const disconnect = vi.fn()

function makeBar(height: number) {
    const bar = document.createElement('div')
    Object.defineProperty(bar, 'offsetHeight', { value: height, configurable: true })
    return bar
}
const padding = () => document.documentElement.style.scrollPaddingTop

describe('useScrollPadding', () => {
    beforeEach(() => {
        disconnect.mockClear()
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(callback: () => void) {
                    resize = callback
                }
                observe() {}
                disconnect = disconnect
            },
        )
    })
    afterEach(() => vi.unstubAllGlobals())

    it('follows the height of the bar, and leaves nothing for the next page', async () => {
        const bar = shallowRef<HTMLElement>()
        const scope = effectScope()
        scope.run(() => useScrollPadding(bar))
        expect(padding()).toBe('')

        const element = makeBar(61)
        bar.value = element
        await nextTick()
        expect(padding()).toBe('61px')

        Object.defineProperty(element, 'offsetHeight', { value: 105 })
        resize()
        expect(padding()).toBe('105px')

        scope.stop()
        expect(padding()).toBe('')
        expect(disconnect).toHaveBeenCalledOnce()
    })

    it('has no effect while a wide screen shows no bar', async () => {
        const bar = shallowRef<HTMLElement | null>(makeBar(61))
        const scope = effectScope()
        scope.run(() => useScrollPadding(bar))
        await nextTick()
        expect(padding()).toBe('61px')

        bar.value = null
        await nextTick()
        expect(padding()).toBe('')
        scope.stop()
    })
})
