import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import type { Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { AdConsent } from '@/composables/useAdConsent'
import menu from '@/data/menu'
import { isAdMissing, showAd } from '@/utils/carbonAd'
import DocsBar from './DocsBar.vue'
import TheSidebar from './TheSidebar.vue'

const consent = ref<AdConsent | null>(null)
vi.mock('@/composables/useAdConsent', () => ({
    useAdConsent: () => ({
        consent,
        setConsent: (value: AdConsent) => (consent.value = value),
    }),
}))

vi.mock('@/utils/carbonAd', async () => ({
    isAdMissing: (await import('vue')).ref(false),
    showAd: vi.fn(),
}))

enableAutoUnmount(afterEach)

const slots = () => document.querySelectorAll('.sidebar-ads')
const press = async (text: string) => {
    const buttons = [...document.querySelectorAll<HTMLElement>('.sidebar-ads button')]
    buttons.find((button) => button.textContent!.trim() === text)!.click()
    await flushPromises()
}
const click = async (selector: string) => {
    document.querySelector<HTMLElement>(selector)!.click()
    await flushPromises()
}

beforeEach(() => {
    vi.mocked(showAd).mockClear()
    isAdMissing.value = false
    consent.value = null
    Element.prototype.scrollIntoView = () => {}
    document.body.innerHTML = '<div id="app"><div id="bar"></div></div>'
})
afterEach(() => {
    document.body.innerHTML = ''
})

async function show(component: Component, props: object) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:page(.*)*', component: { template: '<i />' } }],
    })
    await router.push('/documentation/table')
    const wrapper = mount(component, {
        attachTo: '#bar',
        props,
        global: { plugins: [router], stubs: { transition: true } },
    })
    await flushPromises()
    return wrapper
}

it('asks in the sidebar, and loads nothing before the answer', async () => {
    await show(TheSidebar, { data: menu.documentation })
    expect(slots()).toHaveLength(1)
    expect(slots()[0].previousElementSibling!.classList).toContain('sidebar-search-button')
    expect(slots()[0].nextElementSibling!.tagName).toBe('NAV')
    expect(showAd).not.toHaveBeenCalled()
    await press('Allow ads')
    expect(showAd).toHaveBeenCalledOnce()
})

it('is missing at the end of the page on small screens', async () => {
    await show(TheSidebar, { data: menu.documentation, isEnd: true })
    expect(slots()).toHaveLength(0)
})

it('comes with the menu on phones, and loads once', async () => {
    await show(DocsBar, { menu: menu.documentation })
    expect(slots()).toHaveLength(0)
    await click('.docs-bar-button')
    expect(slots()).toHaveLength(1)
    // It scrolls with the menu, and never covers a part of it
    expect(document.querySelector('.docs-drawer .sidebar-menu')!.lastElementChild).toBe(slots()[0])
    await press('Allow ads')
    expect(document.activeElement!.id).toBe('docs-drawer')
    await click('.docs-drawer-close')
    await click('.docs-bar-button')
    expect(slots()).toHaveLength(1)
    expect(showAd).toHaveBeenCalledOnce()
})

it('goes away without an ad', async () => {
    await show(DocsBar, { menu: menu.documentation })
    await click('.docs-bar-button')
    await press('No ads')
    expect(slots()).toHaveLength(0)
    expect(document.activeElement!.id).toBe('docs-drawer')
})

it('keeps no room for an ad that does not come', async () => {
    await show(TheSidebar, { data: menu.documentation })
    await press('Allow ads')
    isAdMissing.value = true
    await flushPromises()
    expect(slots()).toHaveLength(0)
})
