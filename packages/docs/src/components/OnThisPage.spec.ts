import { globSync, readFileSync } from 'node:fs'

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { usePageHeadings } from '@/composables/usePageHeadings'
import { useSearch } from '@/composables/useSearch'
import OnThisPage from './OnThisPage.vue'

enableAutoUnmount(afterEach)

/** Tells the page which headings are above the line. */
let scroll: (ids: Record<string, boolean>) => void
beforeEach(() => {
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            constructor(callback: (entries: object[]) => void) {
                scroll = (ids) =>
                    callback(
                        Object.entries(ids).map(([id, isIntersecting]) => ({
                            target: document.getElementById(id),
                            isIntersecting,
                        })),
                    )
            }
            observe() {}
            disconnect() {}
        },
    )
    // jsdom has no layout
    Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList
})
afterEach(() => {
    vi.unstubAllGlobals()
    useSearch().close()
})

const PAGE = `
    <h1 id="top">Table</h1>
    <h2 id="sizes" aria-labelledby="sizes-title"><a>#</a><span id="sizes-title">Sizes  and <b>more</b></span></h2>
    <div class="example"><h2 id="inside">In an example</h2></div>
    <h2>Without an address</h2>
    <h3 id="small">Small</h3>
    <h4 id="deep">Deep</h4>
    <h2 id="api">API</h2>`

async function open(folded = false) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/table', component: { template: '<i />' } }],
    })
    await router.push('/table')
    const Page = defineComponent({
        setup() {
            const main = ref<HTMLElement | null>(null)
            const { headings, current } = usePageHeadings(main)
            return () => [
                h(OnThisPage, { headings: headings.value, current: current.value, folded }),
                h('main', { ref: main, id: 'main-content', innerHTML: PAGE }),
            ]
        },
    })
    const wrapper = mount(Page, { attachTo: document.body, global: { plugins: [router] } })
    await nextTick()
    const texts = () => wrapper.findAll('nav a').map((link) => link.text())
    const current = () => wrapper.findAll('[aria-current=location]').map((link) => link.text())
    return { wrapper, router, texts, current }
}

it('lists the headings that a link can lead to, and follows the page', async () => {
    const { wrapper, texts } = await open()
    expect(texts()).toEqual(['Sizes and more', 'Small', 'API'])
    expect(wrapper.get('nav').attributes('aria-label')).toBe('On this page')
    expect(wrapper.findAll('nav a').map((link) => link.attributes('href'))).toEqual([
        '/table#sizes',
        '/table#small',
        '/table#api',
    ])

    wrapper.get('#small').element.insertAdjacentHTML('afterend', '<h2 id="late">Late</h2>')
    await flushPromises()
    expect(texts()).toEqual(['Sizes and more', 'Small', 'Late', 'API'])
})

it('marks the last heading above the line', async () => {
    const { current } = await open()
    expect(current()).toEqual([])
    scroll({ sizes: true, small: true, api: false })
    await nextTick()
    expect(current()).toEqual(['Small'])
    scroll({ small: false })
    await nextTick()
    expect(current()).toEqual(['Sizes and more'])
})

it('opens a section and puts the focus on it', async () => {
    const { wrapper, router } = await open(true)
    const button = wrapper.get('button')
    expect(button.attributes('aria-expanded')).toBe('false')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    await wrapper.get('nav a[href$="#api"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.hash).toBe('#api')
    expect(document.activeElement!.id).toBe('api')
    expect(button.attributes('aria-expanded')).toBe('false')
})

async function openList() {
    const { wrapper } = await open(true)
    const button = wrapper.get('button')
    await button.trigger('click')
    wrapper.get<HTMLElement>('nav a').element.focus()
    return button
}

it.each([
    [
        'Escape',
        () =>
            document.activeElement!.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
            ),
    ],
    ['the search', () => useSearch().open()],
])('closes with %s and gives the focus back', async (_, close) => {
    const button = await openList()
    close()
    // At once, because the search remembers it
    expect(document.activeElement).toBe(button.element)
    await nextTick()
    expect(button.attributes('aria-expanded')).toBe('false')
})

it('closes with a press next to it', async () => {
    const button = await openList()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(button.attributes('aria-expanded')).toBe('false')
})

it('finds every section of the guides and the component pages', () => {
    // A heading without an id is missing in the list, and the one before it stays marked
    const missing = globSync('src/pages/{components,installation,extensions,layout}/**/*.vue')
        .filter((file) => !file.includes('/examples/'))
        .flatMap((file) =>
            (readFileSync(file, 'utf-8').match(/<h2\b[^>]*>/g) ?? [])
                .filter((tag) => !/\s:?id="/.test(tag))
                .map((tag) => `${file}: ${tag}`),
        )
    expect(missing).toEqual([])
})
