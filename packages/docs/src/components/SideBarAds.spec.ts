import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import type { Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { AdConsent } from '@/composables/useAdConsent'
import menu from '@/data/menu'
import DocsBar from './DocsBar.vue'
import TheSidebar from './TheSidebar.vue'

const consent = ref<AdConsent | null>(null)
vi.mock('@/composables/useAdConsent', () => ({
    useAdConsent: () => ({
        consent,
        setConsent: (value: AdConsent) => (consent.value = value),
    }),
}))

const isTall = ref(true)
vi.mock('@/composables/useTouch', () => ({ useTall: () => isTall }))

enableAutoUnmount(afterEach)

const slots = () => document.querySelectorAll('.sidebar-ads')
const script = () => document.querySelector<HTMLScriptElement>('#_carbonads_js')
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
    consent.value = null
    isTall.value = true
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
    mount(component, {
        attachTo: '#bar',
        props,
        global: { plugins: [router], stubs: { transition: true } },
    })
}

it('asks in the sidebar, and loads nothing before the answer', async () => {
    await show(TheSidebar, { data: menu.documentation })
    expect(slots()).toHaveLength(1)
    expect(script()).toBeNull()
    await press('Allow ads')
    expect(script()!.src).toContain('cdn.carbonads.com')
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
    await press('Allow ads')
    expect(document.activeElement!.id).toBe('docs-drawer')
    const first = script()
    expect(first).not.toBeNull()
    await click('.docs-drawer-close')
    await click('.docs-bar-button')
    expect(document.querySelectorAll('#_carbonads_js')).toHaveLength(1)
    expect(script()).toBe(first)
})

it('goes away without an ad', async () => {
    await show(DocsBar, { menu: menu.documentation })
    await click('.docs-bar-button')
    await press('No ads')
    expect(slots()).toHaveLength(0)
    expect(document.activeElement!.id).toBe('docs-drawer')
})

it('keeps no room for an ad that is blocked', async () => {
    await show(TheSidebar, { data: menu.documentation })
    await press('Allow ads')
    script()!.dispatchEvent(new Event('error'))
    await flushPromises()
    expect(slots()).toHaveLength(0)
})

it('does not load in a phone menu that is too short to show it', async () => {
    consent.value = 'granted'
    isTall.value = false
    await show(DocsBar, { menu: menu.documentation })
    await click('.docs-bar-button')
    expect(script()).toBeNull()
})
