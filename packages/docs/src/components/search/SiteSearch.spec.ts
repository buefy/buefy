import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { useSearch } from '@/composables/useSearch'
import { focusTitle } from '@/router/guards'
import SearchDialog from './SearchDialog.vue'
import SiteSearch from './SiteSearch.vue'

enableAutoUnmount(afterEach)

// They load on the first use, which can take longer than a test waits on a busy machine
beforeAll(async () => {
    await Promise.all([
        import('./SearchDialog.vue'),
        import('./searchPages'),
        import('virtual:search-index'),
    ])
}, 60_000)

// jsdom has no layout, so nothing would count as shown
beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
        {},
    ] as unknown as DOMRectList)
    Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
    useSearch().close()
    document.body.innerHTML = ''
})

async function openPage() {
    document.body.innerHTML = `
        <button class="docs-search-button">Search</button>
        <input id="text" />
        <input id="checkbox" type="checkbox" />
        <input id="radio" type="radio" />
        <input id="range" type="range" />
        <button id="opener">Opener</button>
        <main id="main-content"><h1>Title</h1></main>
        <div id="site"></div>`
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:page(.*)*', component: { template: '<i />' } }],
    })
    router.afterEach(focusTitle)
    await router.push('/')
    mount(SiteSearch, { attachTo: '#site', global: { plugins: [router] } })
    return router
}

const press = (key: string, options: KeyboardEventInit = {}, target: Element = document.body) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
    target.dispatchEvent(event)
    return event
}
const find = (selector: string) => document.querySelector<HTMLElement>(selector)
const field = () => find('.search-dialog input') as HTMLInputElement
async function openWith(key: string, options?: KeyboardEventInit) {
    press(key, options)
    await vi.waitFor(() => expect(document.activeElement).toBe(field()))
}
async function type(text: string) {
    field().value = text
    field().dispatchEvent(new Event('input'))
    await flushPromises()
}

it.each([
    ['k', { ctrlKey: true }],
    ['K', { ctrlKey: true }],
    ['/', {}],
    ['/', { shiftKey: true }],
])('opens with %s %o, with the focus in the field', async (key, options) => {
    await openPage()
    await openWith(key, options)
    expect(find('.search-dialog')!.getAttribute('aria-label')).toBe('Search the docs')
})

it('leaves other keys and the text that somebody types alone', async () => {
    await openPage()
    const events = [
        press('k'),
        press('k', { ctrlKey: true, shiftKey: true }),
        press('/', { ctrlKey: true }),
        press('/', {}, find('#text')!),
    ]
    expect(events.some((event) => event.defaultPrevented)).toBe(false)
    expect(useSearch().isOpen.value).toBe(false)
})

it.each(['#checkbox', '#radio', '#range'])(
    'opens with / on %s, which takes no text',
    async (id) => {
        await openPage()
        expect(press('/', {}, find(id)!).defaultPrevented).toBe(true)
        expect(useSearch().isOpen.value).toBe(true)
    },
)

it.each([
    ['л', 'KeyK', true],
    ['k', 'KeyV', true],
    // Another Latin layout, where another letter is at that place
    ['t', 'KeyK', false],
])('opens with Ctrl and %s at %s: %s', async (key, code, expected) => {
    await openPage()
    expect(press(key, { code, ctrlKey: true }).defaultPrevented).toBe(expected)
    expect(useSearch().isOpen.value).toBe(expected)
})

it('does not open behind a dialog, but closes the docs menu', async () => {
    await openPage()
    const dialog = document.createElement('div')
    dialog.className = 'dialog modal is-active'
    document.body.append(dialog)
    press('/')
    press('k', { ctrlKey: true })
    expect(useSearch().isOpen.value).toBe(false)

    // One of the browser
    dialog.className = ''
    const native = document.createElement('dialog')
    native.setAttribute('open', '')
    document.body.append(native)
    press('/')
    press('k', { ctrlKey: true })
    expect(useSearch().isOpen.value).toBe(false)
    native.remove()

    dialog.className = 'docs-drawer'
    dialog.setAttribute('aria-modal', 'true')
    press('/')
    expect(useSearch().isOpen.value).toBe(true)
})

it('closes when another page opens, with the focus on its title', async () => {
    const router = await openPage()
    await openWith('/')
    await router.push('/documentation/button')
    await flushPromises()
    expect(useSearch().isOpen.value).toBe(false)
    expect(document.activeElement).toBe(find('h1'))
})

it('puts the focus on the search button if what had it is gone', async () => {
    await openPage()
    find('#opener')!.focus()
    await openWith('/')
    find('#opener')!.setAttribute('disabled', '')
    useSearch().close()
    await flushPromises()
    expect(document.activeElement).toBe(find('.docs-search-button'))
})

it('names the chosen result to a screen reader, and says how many there are', async () => {
    await openPage()
    await openWith('/')
    expect(field().getAttribute('role')).toBe('combobox')
    expect(field().getAttribute('aria-expanded')).toBe('false')

    await type('date')
    const list = document.getElementById(field().getAttribute('aria-controls')!)!
    const options = [...list.querySelectorAll('[role=option]')]
    const chosen = () => document.getElementById(field().getAttribute('aria-activedescendant')!)
    expect(list.getAttribute('role')).toBe('listbox')
    expect(options.length).toBeGreaterThan(2)
    expect(field().getAttribute('aria-expanded')).toBe('true')
    expect(find('.search-dialog [role=status]')!.textContent).toBe(`${options.length} results`)
    for (const group of list.querySelectorAll('[role=group]')) {
        expect(document.getElementById(group.getAttribute('aria-labelledby')!)).not.toBeNull()
    }

    const moves: [key: string, index: number][] = [
        ['ArrowUp', 0],
        ['ArrowDown', 1],
        ['PageDown', options.length - 1],
        ['ArrowDown', options.length - 1],
        ['PageUp', 0],
    ]
    for (const [key, index] of moves) {
        press(key, {}, field())
        await flushPromises()
        expect(chosen()).toBe(options[index])
        expect(list.querySelectorAll('[aria-selected=true]')).toHaveLength(1)
    }
})

it('stays open for text that is no regular expression', async () => {
    await openPage()
    await openWith('/')
    await type('c++')
    expect(find('.search-dialog [role=status]')!.textContent).toBe('No results for “c++”')
    await type('table')
    expect(find('.search-result-title')!.textContent).toBe('Table')
})

it('gives the focus back to what had it', async () => {
    await openPage()
    find('#opener')!.focus()
    await openWith('k', { ctrlKey: true })
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
    await flushPromises()
    expect(document.activeElement).toBe(find('#opener'))
})

it('puts the focus on the search button if nothing had it', async () => {
    await openPage()
    await openWith('/')
    useSearch().close()
    await flushPromises()
    expect(document.activeElement).toBe(find('.docs-search-button'))
})

it('opens a result and puts the focus on the title of its page', async () => {
    const router = await openPage()
    await openWith('/')
    await type('table')
    press('Enter', {}, field())
    await vi.waitFor(() => expect(document.activeElement).toBe(find('h1')))
    expect(router.currentRoute.value.path).toBe('/documentation/table')
    expect(useSearch().isOpen.value).toBe(false)
})

it('shows what it finds as text', async () => {
    const text = '<img src=x> & "more"'
    const dialog = mount(SearchDialog, {
        props: {
            isOpen: true,
            isComplete: false,
            search: () => [{ title: text, subtitle: text, path: '/a' }],
        },
        global: { plugins: [createRouter({ history: createMemoryHistory(), routes: [] })] },
        attachTo: document.body,
    })
    await dialog.get('input').setValue('img')
    expect(dialog.get('.search-result-title').text()).toBe(text)
    expect(dialog.get('.search-result-text').text()).toBe(text)
    expect(dialog.find('.search-result img').exists()).toBe(false)
    expect(dialog.get('.search-note').text()).toContain('Only the titles')
})
