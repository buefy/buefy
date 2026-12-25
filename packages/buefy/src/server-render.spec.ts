// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, * as exported from './index'
import { templateData, templates } from '../test-browser/templates'

/** These open in `mounted()`, which doesn't run on a server, so they render nothing there. */
const openedOnMount = ['BDialog', 'BSnackbar', 'BToast']

const render = (template: string) => {
    const app = createSSRApp({
        // the plugin doesn't register these two
        components: { BSnackbar: exported.BSnackbar, BToast: exported.BToast },
        template,
        data: templateData,
    })
    app.use(Buefy)
    return renderToString(app)
}

describe('on a server', () => {
    const logged = vi.fn()

    beforeEach(() => {
        logged.mockClear()
        vi.spyOn(console, 'warn').mockImplementation(logged)
        vi.spyOn(console, 'error').mockImplementation(logged)
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.useRealTimers()
    })

    it('has a template for every exported component', () => {
        const components = Object.keys(exported).filter((name) => /^B[A-Z]/.test(name))
        expect(Object.keys(templates).sort()).toEqual(components.sort())
    })

    it.each(Object.keys(templates))('renders %s', async (name) => {
        expect(typeof window).toBe('undefined')
        const html = await render(templates[name])
        expect(/<[a-z]/.test(html)).toBe(!openedOnMount.includes(name))
        expect(logged.mock.calls).toEqual([])
    })

    describe.each(Object.keys(templates))('%s', (name) => {
        // fix #4517, then remove this exception
        it('is the same for each request', { fails: name === 'BColorpicker' }, async () => {
            vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 0, 15, 12) })
            const html = await render(templates[name])
            // a later request, to notice ids made from the time
            vi.setSystemTime(Date.now() + 1000)
            expect(await render(templates[name])).toBe(html)
        })
    })
})
