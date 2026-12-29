import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const manifest = {
    latest: '3.3',
    root: '3.1',
    versions: [
        { id: 'next', version: '3.4.0-rc.2', path: '/next/', tags: [], pages: ['/', '/new'] },
        { id: '3.3', version: '3.3.3', path: '/v3.3/', tags: ['latest'], pages: ['/'] },
        { id: '3.1', version: '3.1.1', path: '/', tags: ['stable'], pages: ['/'] },
    ],
    external: [{ label: '0.9 for Vue 2', url: 'https://v2.buefy.org' }],
}

async function mountMenu(placement: 'sidebar' | 'navbar', path = '/', data = manifest) {
    vi.resetModules()
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(data)))
    vi.doMock('vue-router', () => ({ useRoute: () => ({ path, hash: '' }) }))
    const { default: VersionMenu } = await import('./VersionMenu.vue')
    const menu = mount(VersionMenu, { props: { placement }, attachTo: document.body })
    await flushPromises()
    return menu
}

// the first import compiles the whole library, which can take longer than a test may
beforeAll(() => import('./VersionMenu.vue'), 60_000)

afterEach(() => {
    vi.doUnmock('vue-router')
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
})

describe('VersionMenu', () => {
    it('lists the versions with the page in each, and marks the one being read', async () => {
        const menu = await mountMenu('sidebar')
        const links = menu.findAll('.version-menu-list a')
        expect(links.map((link) => link.attributes('href'))).toEqual([
            '/next/',
            '/v3.3/',
            '/',
            'https://v2.buefy.org',
            'https://github.com/buefy/buefy/releases',
        ])
        // the tests are served from `/`, where the stable release lives
        expect(links.map((link) => link.attributes('aria-current'))).toEqual([
            undefined,
            undefined,
            'true',
            undefined,
            undefined,
        ])
        expect(menu.get('.version-menu-status').text()).toBe('stable')
        // the release candidate by its version
        expect(links[0].text()).toMatch(/^3\.4\.0-rc\.2\s*next$/)
    })

    it('says which versions lack the page', async () => {
        const menu = await mountMenu('sidebar', '/new')
        const notes = menu.findAll('.version-menu-list li').map((item) => item.text())
        expect(notes[0]).not.toContain('no such page')
        expect(notes[1]).toContain('no such page')
        expect(menu.findAll('.version-menu-list a')[1].attributes('href')).toBe('/v3.3/')
    })

    it('opens with its button, and Escape closes it and returns to the button', async () => {
        const menu = await mountMenu('sidebar')
        const button = menu.get('button')
        const popup = menu.get('.version-menu-popup')
        expect(button.attributes('aria-expanded')).toBe('false')
        // `display: none` keeps the links of the closed menu out of the tab order
        expect(popup.isVisible()).toBe(false)

        await button.trigger('click')
        expect(button.attributes('aria-expanded')).toBe('true')
        expect(popup.isVisible()).toBe(true)

        const link = menu.get('.version-menu-list a')
        ;(link.element as HTMLElement).focus()
        await link.trigger('keydown', { key: 'Escape' })
        expect(button.attributes('aria-expanded')).toBe('false')
        expect(document.activeElement).toBe(button.element)
    })

    it('closes when the focus moves out, and when something else is pressed', async () => {
        const menu = await mountMenu('sidebar')
        const button = menu.get('button')
        const outside = document.body.appendChild(document.createElement('button'))

        await button.trigger('click')
        await menu.trigger('focusout', { relatedTarget: outside })
        expect(button.attributes('aria-expanded')).toBe('false')

        await button.trigger('click')
        // a click on a link moves the focus nowhere in some browsers, and must still work
        await menu.trigger('focusout', { relatedTarget: null })
        expect(button.attributes('aria-expanded')).toBe('true')
        outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
        await flushPromises()
        expect(button.attributes('aria-expanded')).toBe('false')
    })

    it('keeps other versions behind a button', async () => {
        const old = (id: string) => ({
            id,
            version: `${id}.0`,
            path: `/v${id}/`,
            tags: [],
            pages: ['/'],
        })
        const versions = [...manifest.versions, old('3.2'), old('3.0')]
        const menu = await mountMenu('sidebar', '/', { ...manifest, versions })
        await menu.get('.version-menu-button').trigger('click')
        const button = menu.get('.version-menu-more')
        const list = menu.get(`#${button.attributes('aria-controls')}`)
        expect(list.findAll('a').map((link) => link.text())).toEqual(['3.2.0', '3.0.0'])
        expect(button.attributes('aria-expanded')).toBe('false')
        expect(list.isVisible()).toBe(false)

        await button.trigger('click')
        expect(button.attributes('aria-expanded')).toBe('true')
        expect(list.isVisible()).toBe(true)
    })

    it('gives the two menus of a page their own ids', async () => {
        const sidebar = await mountMenu('sidebar')
        expect(sidebar.get('button').attributes('aria-controls')).toBe('version-menu-list-sidebar')
        expect(sidebar.find('#version-menu-list-sidebar').exists()).toBe(true)
        const navbar = await mountMenu('navbar')
        expect(navbar.get('button').attributes('aria-controls')).toBe('version-menu-list-navbar')
        // both say what they are
        expect(sidebar.get('button').text()).toMatch(/^Version:\s*Buefy \d/)
        expect(navbar.get('button').text()).toMatch(/^Version:\s*\d/)
    })
})
