import { createSSRApp, defineAsyncComponent, nextTick } from 'vue'
import type { Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest'

import { part } from '../../test-adapters/parts'
import { BStepItem, BSteps } from '../components/steps'
import { BTabItem, BTabs } from '../components/tabs'
import ConfigProgrammatic from './ConfigComponent'

type Components = Record<string, Component>

const browser: Components = { BTabs, BTabItem, BSteps, BStepItem }
let server: Components

beforeAll(async () => {
    // Buefy checks for a server when it's loaded, so the HTML has to come from another copy
    vi.resetModules()
    vi.stubGlobal('window', undefined)
    const tabs = await import('../components/tabs')
    const steps = await import('../components/steps')
    const config = await import('./ConfigComponent')
    vi.unstubAllGlobals()
    // the other copy has options of its own, and the tests can run with a CSS adapter
    config.default.setOptions(ConfigProgrammatic.getOptions())
    server = {
        BTabs: tabs.BTabs,
        BTabItem: tabs.BTabItem,
        BSteps: steps.BSteps,
        BStepItem: steps.BStepItem,
    }
})

afterEach(() => {
    document.body.innerHTML = ''
})

const serve = async (template: string, components: Components = {}) => {
    const host = document.createElement('div')
    host.innerHTML = await renderToString(
        createSSRApp({ template, components: { ...server, ...components } }),
    )
    document.body.append(host)
    return host
}

/** Takes over the HTML in `host`, and returns what Vue has reported. */
const hydrate = async (template: string, host: Element, options: Component = {}) => {
    const problems: unknown[] = []
    const report = (message: unknown) => void problems.push(message)
    const warn = vi.spyOn(console, 'warn').mockImplementation(report)
    const error = vi.spyOn(console, 'error').mockImplementation(report)
    const app = createSSRApp({ template, components: browser, ...(options as object) })
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        warn.mockRestore()
        error.mockRestore()
    })
    await nextTick()
    return problems
}

const activeItem = `:is(${part('tabs.item', 'selected')}, ${part('steps.item', 'selected')})`
const kinds = [
    ['tabs', 'b-tabs', 'b-tab-item'],
    ['steps', 'b-steps', 'b-step-item'],
]

describe.each(kinds)('the buttons of %s from a server', (_, parent, item) => {
    const items = `<${item} label="A">A</${item}><${item} label="B">B</${item}>`
    const template = `<${parent} :model-value="1">${items}</${parent}>`
    const activeLink = (host: Element) => host.querySelector<HTMLElement>(`${activeItem} a`)!

    it('keep the focus when the browser replaces them', async () => {
        const host = await serve(template)
        const before = activeLink(host)
        before.tabIndex = 0
        before.focus()
        expect(document.activeElement).toBe(before)

        expect(await hydrate(template, host)).toEqual([])
        expect(before.isConnected).toBe(false)
        expect(document.activeElement).toBe(activeLink(host))
        expect(activeLink(host).textContent).toContain('B')
    })

    it('leave the focus alone when the app has moved it', async () => {
        const page = `<div><input ref="input">${template}</div>`
        const host = await serve(page)
        const before = activeLink(host)
        before.tabIndex = 0
        before.focus()

        await hydrate(page, host, {
            mounted(this: { $refs: { input: HTMLElement } }) {
                this.$refs.input.focus()
            },
        } as Component)
        expect(before.isConnected).toBe(false)
        expect(document.activeElement).toBe(host.querySelector('input'))
    })
})

it('takes over text and comments in the navigation of steps', async () => {
    const template = `<b-steps><b-step-item label="A" /><template #navigation="{ next }">Go <i v-if="!next">to</i><b>on</b></template></b-steps>`
    const host = await serve(template)
    const [html, text] = [host.innerHTML, host.textContent]
    expect(html).toContain('Go <!--v-if--><b>on</b>')
    expect(await hydrate(template, host)).toEqual([])
    expect(host.textContent).toBe(text)
})

describe('a tab that the browser still has to load', () => {
    const tab = (label: string) =>
        `<b-tab-item label="${label}" value="${label}">${label}</b-tab-item>`
    const late = (components: Components) => ({ components, template: tab('Late') })

    /** The server has loaded the tab for an earlier request, so its HTML is complete. */
    const start = async (template: string) => {
        const host = await serve(template, { LateTab: late(server) })
        let load!: (tab: Component) => void
        const LateTab = defineAsyncComponent(() => new Promise<Component>((r) => (load = r)))
        const problems = await hydrate(template, host, {
            components: { ...browser, LateTab },
        } as Component)
        return {
            host,
            problems,
            finish: async () => {
                load(late(browser))
                await vi.waitFor(() =>
                    expect(host.querySelector('nav')!.textContent).toContain('Late'),
                )
                await nextTick()
            },
        }
    }

    const shown = (host: Element) =>
        Array.from(host.querySelectorAll<HTMLElement>(part('tabs.panel')))
            .filter((el) => el.style.display !== 'none' && !el.hidden)
            .map((el) => el.textContent)

    it('is hidden while another one is active, and can be opened later', async () => {
        const { host, problems, finish } = await start(
            `<b-tabs :model-value="1" :animated="false">${tab('A')}<late-tab /></b-tabs>`,
        )
        expect(shown(host)).toEqual(['A'])
        await finish()
        expect(shown(host)).toEqual(['A'])

        host.querySelectorAll<HTMLElement>('[role=tab]')[1].click()
        await vi.waitFor(() => expect(shown(host)).toEqual(['Late']))
        expect(problems).toEqual([])
    })

    it('stays visible while no other one is active', async () => {
        const { host, problems, finish } = await start(
            `<b-tabs model-value="Late" :animated="false">${tab('A')}<late-tab /></b-tabs>`,
        )
        expect(shown(host)).toEqual(['Late'])
        await finish()
        expect(shown(host)).toEqual(['Late'])
        expect(problems).toEqual([])
    })
})
