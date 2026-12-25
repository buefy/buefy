import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick } from 'vue'
import type { App, Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import BStepItem from '../components/steps/StepItem.vue'
import BSteps from '../components/steps/Steps.vue'
import BTabItem from '../components/tabs/TabItem.vue'
import BTabs from '../components/tabs/Tabs.vue'

const tabs: Component = {
    components: { BTabs, BTabItem },
    template: `
        <b-tabs>
            <b-tab-item label="A">A</b-tab-item>
            <b-tab-item label="B">B</b-tab-item>
        </b-tabs>`,
}

const steps: Component = {
    components: { BSteps, BStepItem },
    template: `
        <b-steps>
            <b-step-item label="A">A</b-step-item>
            <b-step-item label="B">B</b-step-item>
        </b-steps>`,
}

describe('TabbedChildMixin with server-side rendering', () => {
    let app: App | undefined

    afterEach(() => {
        app?.unmount()
        app = undefined
        document.body.innerHTML = ''
        vi.restoreAllMocks()
    })

    async function hydrate(component: Component) {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        const root = document.createElement('div')
        document.body.appendChild(root)
        root.innerHTML = await renderToString(createSSRApp(component))
        // Vue's `uid` has moved on since the server rendered, as in a real app
        app = createSSRApp(component)
        app.mount(root)
        await nextTick()
        return { root, problems: [...warn.mock.calls, ...error.mock.calls] }
    }

    it('renders the same HTML for every request (#4502)', async () => {
        for (const component of [tabs, steps]) {
            const first = await renderToString(createSSRApp(component))
            expect(await renderToString(createSSRApp(component))).toBe(first)
        }
    })

    it.each([
        ['tabs', tabs],
        ['steps', steps],
    ])('hydrates %s without mismatches (#4502)', async (_name, component) => {
        const { problems } = await hydrate(component)
        expect(problems).toEqual([])
    })

    it('links tabs and panels to each other after hydration (#4502)', async () => {
        const { root } = await hydrate(tabs)
        const links = [...root.querySelectorAll('[role="tab"]')]
        const panels = [...root.querySelectorAll('[role="tabpanel"]')]
        expect(links).toHaveLength(2)
        expect(new Set(panels.map((panel) => panel.id)).size).toBe(2)
        links.forEach((link, i) => {
            expect(link.getAttribute('aria-controls')).toBe(panels[i].id)
            expect(panels[i].getAttribute('aria-labelledby')).toBe(link.id)
        })
    })

    it('renders ids made from `value` on the server', async () => {
        const html = await renderToString(
            createSSRApp({
                components: { BTabs, BTabItem },
                template: '<b-tabs><b-tab-item value="a" label="A">A</b-tab-item></b-tabs>',
            }),
        )
        expect(html).toContain('id="a-content"')
        expect(html).toContain('aria-labelledby="a-label"')
    })
})
