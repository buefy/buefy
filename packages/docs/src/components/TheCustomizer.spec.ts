import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import TheCustomizer from './TheCustomizer.vue'

vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/documentation/table' }) }))

// jsdom has no `showModal()`, nor `IntersectionObserver`
const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
})
beforeEach(() => {
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe = vi.fn()
            disconnect = vi.fn()
        },
    )
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = function () {
        this.open = false
        this.dispatchEvent(new Event('close'))
    }
})
afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
})

async function openPanel() {
    const wrapper = mount(TheCustomizer, { attachTo: document.body })
    expect(wrapper.find('dialog').exists()).toBe(false)
    await wrapper.get('.customizer-toggle').trigger('click')
    await vi.waitFor(() => wrapper.get('dialog'), 20_000)
    await flushPromises()
    return wrapper
}

describe('TheCustomizer', () => {
    it('opens as a modal dialog, and again after it was closed', async () => {
        const wrapper = await openPanel()
        const dialog = wrapper.get('dialog').element as HTMLDialogElement
        expect(showModal).toHaveBeenCalledOnce()

        await wrapper.get('.customizer-close').trigger('click')
        expect(dialog.open).toBe(false)
        expect(wrapper.get('.customizer-toggle').attributes('aria-expanded')).toBe('false')

        await wrapper.get('.customizer-toggle').trigger('click')
        await flushPromises()
        expect(dialog.open).toBe(true)
    })

    it('gives every field a name of its own', async () => {
        const wrapper = await openPanel()
        const names = wrapper.findAll('input, select').map(({ element }) => {
            const { labels } = element as HTMLInputElement
            const labelledby = element.getAttribute('aria-labelledby')
            return (
                labels?.[0]?.textContent!.trim() ??
                document.getElementById(labelledby ?? '')?.textContent!.trim()
            )
        })
        // 6 colors, 4 sliders, the list of components, and the 2 variables of Table
        expect(names).toHaveLength(13)
        expect(names.every(Boolean)).toBe(true)
        expect(new Set(names).size).toBe(names.length)
        const ids = wrapper.findAll('[id]').map(({ element }) => element.id)
        expect(new Set(ids).size).toBe(ids.length)
    })
})
