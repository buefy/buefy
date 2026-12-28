import { createMemoryHistory, createRouter } from 'vue-router'
import { createApp } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { focusTitle, onErrorGlobal } from './guards'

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
    const page = (title: string) => ({
        template: `<main id="main-content" tabindex="-1"><h1>${title}</h1><input></main>`,
    })

    async function openSite() {
        document.body.innerHTML = '<a href="/table">Table</a><div></div>'
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/', component: page('Home') },
                { path: '/table', component: page('Table') },
            ],
        })
        router.afterEach(focusTitle)
        createApp({ template: '<router-view />' }).use(router).mount('div')
        await router.push('/')
        document.querySelector('a')!.focus()
        return router
    }
    const focused = () => document.activeElement?.textContent

    it('goes to the title of the new page', async () => {
        const router = await openSite()
        expect(focused()).toBe('Table')
        expect(document.activeElement?.tagName).toBe('A')

        await router.push('/table')
        await vi.waitFor(() => expect(document.activeElement?.tagName).toBe('H1'))
        expect(focused()).toBe('Table')
    })

    it('stays with a link to a heading, or to the same page', async () => {
        const router = await openSite()
        await router.push('/table#api')
        await router.push('/table?a=1')
        await new Promise((resolve) => setTimeout(resolve))
        expect(document.activeElement?.tagName).toBe('A')
    })
})
