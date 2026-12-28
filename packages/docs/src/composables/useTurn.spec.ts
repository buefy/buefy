import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'

import { finishParts, useTurn } from './useTurn'

const Part = defineComponent({
    setup: () => ({ isReady: useTurn() }),
    template: '<p>{{ isReady }}</p>',
})
const Page = { components: { Part }, template: '<div><Part v-for="i in 6" :key="i" /></div>' }

/** Where the parts start. The window of jsdom is 768 pixels high. */
let top = 1000

beforeEach(() => {
    top = 1000
    vi.useFakeTimers()
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
        () => ({ top }) as DOMRect,
    )
})
afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    window.location.hash = ''
})

const statesOf = (page: ReturnType<typeof mount>) =>
    page.findAll('p').map((part) => part.text() === 'true')

/** The first timer starts when the window is full. */
async function measured(page: ReturnType<typeof mount>) {
    await page.vm.$nextTick()
    await page.vm.$nextTick()
}

describe('useTurn', () => {
    it('gives the first parts their turn at once, and the others one by one', async () => {
        const page = mount(Page)
        const ready = () => statesOf(page).filter(Boolean).length
        expect(statesOf(page)).toEqual([true, true, false, false, false, false])
        await measured(page)
        for (const count of [3, 4, 5, 6]) {
            await vi.advanceTimersToNextTimerAsync()
            expect(ready()).toBe(count)
        }
        page.unmount()
    })

    it('fills the window before it is painted', async () => {
        top = 500
        const page = mount(Page)
        // No timer runs
        for (let i = 0; i < 20; i++) await page.vm.$nextTick()
        expect(statesOf(page)).not.toContain(false)
        vi.runAllTimers()
        page.unmount()
    })

    it('starts again on the next page', async () => {
        const first = mount(Page)
        first.unmount()
        const page = mount(Page)
        expect(statesOf(page)).toEqual([true, true, false, false, false, false])
        await measured(page)
        await vi.runAllTimersAsync()
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })

    it('shows all parts for a link to a heading', () => {
        window.location.hash = '#selection'
        const page = mount(Page)
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })

    it('shows all parts when asked, before the router scrolls to a heading', async () => {
        const page = mount(Page)
        finishParts()
        await page.vm.$nextTick()
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })

    it('shows all parts when the reader scrolls to one that is not there', async () => {
        const page = mount(Page)
        await measured(page)
        window.dispatchEvent(new Event('scroll'))
        await page.vm.$nextTick()
        expect(statesOf(page)).toContain(false)
        top = 700
        window.dispatchEvent(new Event('scroll'))
        await page.vm.$nextTick()
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })

    it('shows all parts before the End key scrolls', async () => {
        const page = mount(Page)
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
        await page.vm.$nextTick()
        expect(statesOf(page)).toContain(false)
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }))
        await page.vm.$nextTick()
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })

    it('shows all parts when the reader takes the scrollbar', async () => {
        vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000)
        const page = mount(Page)
        window.dispatchEvent(new MouseEvent('pointerdown', { clientX: 500 }))
        await page.vm.$nextTick()
        expect(statesOf(page)).toContain(false)
        window.dispatchEvent(new MouseEvent('pointerdown', { clientX: 1005 }))
        await page.vm.$nextTick()
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })

    it('stops listening when all parts are there', async () => {
        const remove = vi.spyOn(window, 'removeEventListener')
        const page = mount(Page)
        finishParts()
        expect(remove.mock.calls.map(([name]) => name).sort()).toEqual([
            'beforeprint',
            'keydown',
            'pointerdown',
            'scroll',
        ])
        page.unmount()
    })

    it('shows all parts for print', async () => {
        const page = mount(Page)
        window.dispatchEvent(new Event('beforeprint'))
        await page.vm.$nextTick()
        expect(statesOf(page)).not.toContain(false)
        page.unmount()
    })
})
