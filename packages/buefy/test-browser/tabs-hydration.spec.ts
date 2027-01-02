import { createApp, nextTick, type App } from 'vue'
import { expect, it, onTestFinished, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'

import '../src/scss/versions/buefy-bulma-bundle.scss'
import { part } from '../test-adapters/parts'
import { createTestApp } from './app'

const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * All elements with their attributes, but without what may differ: ids made from Vue's
 * `uid`, empty attributes, and how a server writes styles and `disabled`.
 */
const structure = (host: Element) =>
    Array.from(host.querySelectorAll<HTMLElement>('*'), (el) => [
        el.tagName,
        ...Array.from(el.attributes, ({ name, value }) => {
            if (name === 'style') return el.style.cssText && `style=${el.style.cssText}`
            if (name === 'disabled') return name
            return value === '' || /^\d+-(label|content)$/.test(value) ? '' : `${name}=${value}`
        })
            .filter(Boolean)
            .sort(),
        el.children.length ? '' : el.textContent!.trim(),
    ])

const serve = async (template: string) => {
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServer(template)
    document.body.append(host)
    onTestFinished(() => host.remove())
    return host
}

const start = (template: string, host: Element, create?: typeof createApp) => {
    const problems: string[] = []
    const app: App = createTestApp(template, create)
    app.config.warnHandler = (message) => {
        problems.push(message)
    }
    const log = vi.spyOn(console, 'error').mockImplementation((message) => {
        problems.push(String(message))
    })
    app.mount(host)
    onTestFinished(() => {
        log.mockRestore()
        app.unmount()
    })
    return problems
}

const tab = (label: string, attrs = '') =>
    `<b-tab-item label="${label}" ${attrs}>${label}</b-tab-item>`
const step = (label: string, attrs = '') =>
    `<b-step-item label="${label}" ${attrs}>${label}</b-step-item>`
const abc = tab('A') + tab('B') + tab('C')
const steps = step('A') + step('B') + step('C')

const cases: Record<string, string> = {
    tabs: `<b-tabs>${abc}</b-tabs>`,
    'tabs without animation': `<b-tabs :animated="false">${abc}</b-tabs>`,
    'tabs with an index': `<b-tabs :model-value="1">${abc}</b-tabs>`,
    'tabs with an index that is too high': `<b-tabs :model-value="9">${abc}</b-tabs>`,
    'tabs with a value': `<b-tabs model-value="b">${tab('A', 'value="a"')}${tab('B', 'value="b"')}</b-tabs>`,
    'tabs with an unknown value': `<b-tabs model-value="x">${tab('A', 'value="a"')}</b-tabs>`,
    'tabs with null': `<b-tabs :model-value="null">${abc}</b-tabs>`,
    'tabs with destroy-on-hide': `<b-tabs destroy-on-hide :model-value="1">${abc}</b-tabs>`,
    'invisible and disabled tabs': `<b-tabs>${tab('A', ':visible="false"')}${tab('B', 'disabled')}${tab('C')}</b-tabs>`,
    'invisible tabs with destroy-on-hide': `<b-tabs destroy-on-hide>${tab('A', ':visible="false"')}${tab('B')}</b-tabs>`,
    'v-if and v-for': `<b-tabs :model-value="1">${tab('No', 'v-if="false"')}<b-tab-item v-for="n in 3" :key="n" :label="'T' + n">{{ n }}</b-tab-item></b-tabs>`,
    'a component around a tab': `<b-tabs :model-value="1">${tab('A')}<wrapped-tab label="W" /></b-tabs>`,
    'a header slot': `<b-tabs><b-tab-item><template #header>One <!-- note --><b-tag>1</b-tag></template>A</b-tab-item></b-tabs>`,
    'start and end slots': `<b-tabs><template #start><i>s</i></template>${abc}<template #end><i>e</i></template></b-tabs>`,
    'vertical tabs with a position': `<b-tabs vertical position="is-right" expanded type="is-boxed">${abc}</b-tabs>`,
    'no tabs': `<b-tabs />`,
    'attributes on a tab': `<b-tabs>${tab('A', 'tabindex="3" style="color: red"')}${tab('B', 'tabindex="3" style="color: red"')}</b-tabs>`,
    'tabs with an order': `<b-tabs>${tab('A', ':order="2"')}${tab('B', ':order="1"')}</b-tabs>`,
    'nested and repeated tabs': `<div><b-tabs><b-tab-item label="X"><b-tabs :model-value="2">${abc}</b-tabs></b-tab-item></b-tabs><b-tabs :model-value="1">${abc}</b-tabs></div>`,
    steps: `<b-steps>${steps}</b-steps>`,
    'steps with an index': `<b-steps :model-value="2">${steps}</b-steps>`,
    'steps with a value': `<b-steps model-value="b">${step('A', 'value="a"')}${step('B', 'value="b" icon="check"')}</b-steps>`,
    'vertical steps': `<b-steps vertical position="is-right" size="is-small" :model-value="1">${steps}</b-steps>`,
    'clickable and invisible steps': `<b-steps>${step('A', 'step="1"')}${step('B', 'clickable')}${step('C', ':visible="false"')}</b-steps>`,
    'steps without navigation': `<b-steps :has-navigation="false">${steps}</b-steps>`,
    'a navigation slot': `<b-steps :model-value="1">${steps}<template #navigation="{ previous, next }">Go <b-button :disabled="previous.disabled">P</b-button><b-button :disabled="next.disabled">N</b-button></template></b-steps>`,
    'a component around a step': `<b-steps :model-value="1">${step('A')}<wrapped-step label="W" /></b-steps>`,
}

it.each(Object.keys(cases))('takes over %s', async (name) => {
    const host = await serve(cases[name])
    const server = structure(host)
    const problems = start(cases[name], host)
    await wait()
    expect(problems).toEqual([])
    // so nothing moves on the page
    expect(structure(host)).toEqual(server)

    const browser = document.createElement('div')
    document.body.append(browser)
    onTestFinished(() => browser.remove())
    start(cases[name], browser, createApp)
    // the end of the transitions that only this one has
    await vi.waitFor(() => expect(structure(browser)).toEqual(server))
})

it('still animates the content with animate-initially', async () => {
    const template = `<b-tabs animate-initially>${abc}</b-tabs>`
    const host = await serve(template)
    const server = structure(host)
    const problems = start(template, host)
    await nextTick()
    expect(host.querySelector(part('tabs.panel'))!.className).toContain('v-enter-active')
    await vi.waitFor(() => expect(structure(host)).toEqual(server))
    expect(problems).toEqual([])
})

it('takes over tabs of which one loads later', async () => {
    const template = `<b-tabs>${tab('A')}<async-tab label="Late" /></b-tabs>`
    const host = await serve(template)
    const problems = start(template, host)
    const labels = () => Array.from(host.querySelectorAll('[role=tab]'), (el) => el.textContent)
    await wait()
    expect(labels()).toEqual(['A'])
    await vi.waitFor(() => expect(labels()).toEqual(['A', 'Late']))
    expect(problems).toEqual([])
})

it.each([
    ['tabs', 'b-tab-item'],
    ['steps', 'b-step-item'],
])('takes over a list below the items, in an app that extends %s', async (name, item) => {
    const template = `<${name}-with-list-below :model-value="1"><${item} label="A">A</${item}><${item} label="B">B</${item}></${name}-with-list-below>`
    const host = await serve(template)
    const problems = start(template, host)
    await wait()
    expect(problems).toEqual([])
    expect(Array.from(host.querySelectorAll('li'), (el) => el.textContent)).toEqual(['A', 'B'])
})

/** The labels, with a star at the active one, and the contents that can be seen. */
const visible = (host: Element) => [
    Array.from(host.querySelectorAll('li'), (el) =>
        el.matches(part('tabs.item', 'selected')) ? `${el.textContent}*` : el.textContent,
    ).join(),
    Array.from(host.querySelectorAll<HTMLElement>(part('tabs.panel')))
        .filter((el) => el.offsetParent)
        .map((el) => el.textContent)
        .join(),
]

it.each(['', 'destroy-on-hide'])(
    'shows one content when the active tab still has to load %s',
    async (attrs) => {
        const template = `<b-tabs :model-value="2" :animated="false" ${attrs}>${tab('A')}${tab('B')}<shared-async-tab label="Late" /></b-tabs>`
        const host = await serve(template)
        expect(visible(host)).toEqual(['A,B,Late*', 'Late'])
        const problems = start(template, host)
        await wait()
        expect(visible(host)).toEqual(['A,B*', 'B'])
        await vi.waitFor(() => expect(visible(host)).toEqual(['A,B*,Late', 'B']))
        // it isn't hidden for good
        await userEvent.click(host.querySelectorAll('[role=tab]')[2])
        await vi.waitFor(() => expect(visible(host)).toEqual(['A,B,Late*', 'Late']))
        expect(problems).toEqual([])
    },
)

it('keeps the content of a tab that still has to load when no other is active', async () => {
    const template = `<b-tabs model-value="late" :animated="false">${tab('A', 'value="a"')}<shared-async-tab label="Late" value="late" /></b-tabs>`
    const host = await serve(template)
    const problems = start(template, host)
    await wait()
    expect(visible(host)).toEqual(['A', 'Late'])
    await vi.waitFor(() => expect(visible(host)).toEqual(['A,Late*', 'Late']))
    expect(problems).toEqual([])
})

it('works after hydration, and links the tabs to their content', async () => {
    const template = `<b-tabs>${abc}</b-tabs>`
    const host = await serve(template)
    const problems = start(template, host)
    await wait()
    const links = Array.from(host.querySelectorAll<HTMLElement>('[role=tab]'))
    const panels = Array.from(host.querySelectorAll<HTMLElement>('[role=tabpanel]'))
    expect(links.map((el) => el.getAttribute('aria-controls'))).toEqual(panels.map((el) => el.id))
    await userEvent.click(links[2])
    await vi.waitFor(() =>
        expect(panels.map((el) => getComputedStyle(el).display === 'none')).toEqual([
            true,
            true,
            false,
        ]),
    )
    expect(problems).toEqual([])
})

it('keeps the focus on a tab, so that the arrow keys work', async () => {
    const template = `<b-tabs :model-value="1">${abc}</b-tabs>`
    const host = await serve(template)
    const label = () => document.activeElement?.textContent
    host.querySelector<HTMLElement>('[role=tab][tabindex="0"]')!.focus()
    expect(label()).toBe('B')
    start(template, host)
    await wait()
    expect(label()).toBe('B')
    await userEvent.keyboard('{ArrowRight}')
    expect(label()).toBe('C')
})

it('keeps the focus inside a shadow DOM', async () => {
    const template = `<b-tabs :model-value="1">${abc}</b-tabs>`
    const shadow = (await serve('<div />')).attachShadow({ mode: 'open' })
    const host = document.createElement('div')
    host.innerHTML = await commands.renderOnServer(template)
    shadow.append(host)
    host.querySelector<HTMLElement>('[role=tab][tabindex="0"]')!.focus()
    start(template, host)
    await wait()
    expect(shadow.activeElement?.textContent).toBe('B')
})
