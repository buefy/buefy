import { createMemoryHistory, createRouter } from 'vue-router'
import { createApp } from 'vue'
import type { RouteMeta } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { focusTitle, isFirstPage, onErrorGlobal } from './guards'

describe('a page whose file is gone after a deployment', () => {
    const setup = () => {
        const assign = vi.fn()
        vi.stubGlobal('location', { assign })
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        vi.spyOn(console, 'error').mockImplementation(() => {})
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/', component: { template: '<p>Page</p>' } },
                { path: '/gone', component: () => Promise.reject(new TypeError('Failed')) },
            ],
        })
        router.onError(onErrorGlobal)
        return { assign, router }
    }

    afterEach(() => {
        vi.unstubAllGlobals()
        vi.restoreAllMocks()
    })

    it('is opened with a full page load', async () => {
        const { assign, router } = setup()
        await router.push('/')
        await expect(router.push('/gone?a=1#b')).rejects.toThrow('Failed')
        expect(assign.mock.calls).toEqual([['/gone?a=1#b']])
    })

    it('is not loaded again and again', async () => {
        const { assign, router } = setup()
        await expect(router.push('/gone')).rejects.toThrow('Failed')
        expect(assign).not.toHaveBeenCalled()
        expect(console.error).toHaveBeenCalledOnce()
    })
})

describe('the focus after a link', () => {
    // jsdom has no layout, so nothing would count as shown
    beforeEach(() => {
        vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([
            {},
        ] as unknown as DOMRectList)
    })

    const page = (title: string) => ({
        template: `<main id="main-content" tabindex="-1"><h1>${title}</h1><h2 id="api">API of ${title}</h2></main>`,
    })

    async function openSite() {
        document.body.innerHTML = '<a href="/table">Table</a><div></div>'
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/', component: page('Home') },
                {
                    path: '/',
                    // Like the pages of the docs, whose links at the end stay when the page changes
                    component: {
                        template: `<main id="main-content" tabindex="-1">
                            <router-view /><input><a class="next">Next</a></main>`,
                    },
                    children: [
                        { path: 'table', component: { template: '<h1>Table</h1>' } },
                        { path: 'tabs', component: { template: '<h1>Tabs</h1>' } },
                        {
                            path: 'search',
                            component: {
                                template: '<h1>Search</h1><input class="own">',
                                mounted: () => document.querySelector<HTMLElement>('.own')!.focus(),
                            },
                        },
                    ],
                },
                {
                    path: '/lesson',
                    component: page('Lesson'),
                    meta: { focusesTitle: true } as RouteMeta,
                },
            ],
        })
        router.afterEach(focusTitle)
        createApp({ template: '<router-view />' }).use(router).mount('div')
        await router.push('/')
        document.querySelector('a')!.focus()
        return router
    }
    const focused = () => {
        const { tagName, textContent } = document.activeElement!
        return `${tagName} ${textContent}`
    }
    const settle = () => new Promise((resolve) => setTimeout(resolve))

    it('goes to the title of the new page', async () => {
        const router = await openSite()
        expect(isFirstPage()).toBe(true)
        expect(focused()).toBe('A Table')
        await router.push('/table')
        await settle()
        expect(focused()).toBe('H1 Table')
        expect(isFirstPage()).toBe(false)
    })

    it('leaves a link in the page that stays when the page changes', async () => {
        const router = await openSite()
        await router.push('/table')
        await settle()
        document.querySelector<HTMLElement>('.next')!.focus()
        await router.push('/tabs')
        await settle()
        expect(focused()).toBe('H1 Tabs')
    })

    it('goes to the heading that the link leads to, or else to the title', async () => {
        const router = await openSite()
        await router.push('/table')
        await router.push('/#api')
        await settle()
        expect(focused()).toBe('H2 API of Home')
        await router.push('/table#gone')
        await vi.waitFor(() => expect(focused()).toBe('H1 Table'))
        // Ends the wait for the heading, which would outlive the test
        history.pushState(null, '', '#next')
        await new Promise((resolve) => setTimeout(resolve, 50))
    })

    it('stays where a page puts it itself', async () => {
        const router = await openSite()
        await router.push('/search')
        await settle()
        expect(document.activeElement?.className).toBe('own')
    })

    it('stays when the page stays, or puts it on its title later', async () => {
        const router = await openSite()
        await router.push('/?a=1')
        await settle()
        expect(focused()).toBe('A Table')
        await router.push('/lesson')
        await settle()
        expect(focused()).toBe('A Table')
    })
})
