import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { onErrorGlobal } from './guards'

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
