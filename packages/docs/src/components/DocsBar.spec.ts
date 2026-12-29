import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { useSearch } from '@/composables/useSearch'
import menu from '@/data/menu'
import { focusTitle } from '@/router/guards'
import DocsBar from './DocsBar.vue'

enableAutoUnmount(afterEach)

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const drawer = () => find('.sidebar-content')
const isOpen = () => drawer().style.display !== 'none'
const isInert = () => find('#app').hasAttribute('inert')

beforeEach(async () => {
    Element.prototype.scrollIntoView = () => {}
    document.body.innerHTML =
        '<div id="app"><div id="bar"></div><main id="main-content"><h1>Title</h1></main></div>'
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:page(.*)*', component: { template: '<i />' } }],
    })
    router.afterEach(focusTitle)
    await router.push('/documentation/table')
    mount(DocsBar, {
        attachTo: '#bar',
        props: { menu: menu.documentation },
        global: { plugins: [router], stubs: { transition: true } },
    })
    find('.docs-bar-button').click()
    await flushPromises()
})
afterEach(() => {
    useSearch().close()
    document.body.innerHTML = ''
})

it('opens as a dialog, on the page that is shown', () => {
    expect(isOpen()).toBe(true)
    expect(isInert()).toBe(true)
    expect(find('.docs-bar-button').getAttribute('aria-expanded')).toBe('true')
    const dialog = document.getElementById(find('.docs-bar-button').getAttribute('aria-controls')!)!
    expect(dialog.getAttribute('role')).toBe('dialog')
    expect(dialog.getAttribute('aria-label')).toBe('Docs menu')
    expect(document.activeElement).toBe(find('.docs-drawer [aria-current=page]'))
    expect(document.activeElement!.getAttribute('href')).toBe('/documentation/table')
})

it.each([
    ['Escape', () => document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))],
    ['its button', () => find('.docs-drawer-close').click()],
])('closes with %s and gives the focus back', async (_, close) => {
    close()
    await flushPromises()
    expect(isOpen()).toBe(false)
    expect(isInert()).toBe(false)
    expect(document.activeElement).toBe(find('.docs-bar-button'))
})

it.each(['/documentation/button', '/documentation/table'])(
    'closes after a click on %s, with the focus on the title',
    async (path) => {
        find(`.docs-drawer a[href="${path}"]`).click()
        await flushPromises()
        expect(isOpen()).toBe(false)
        expect(isInert()).toBe(false)
        expect(document.activeElement).toBe(find('h1'))
    },
)

it('closes for the search, which gives the focus back to the bar', async () => {
    useSearch().open()
    expect(document.activeElement).toBe(find('.docs-bar-button'))
    await flushPromises()
    expect(isOpen()).toBe(false)
})
