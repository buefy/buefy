// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { createSSRApp, defineAsyncComponent, defineComponent } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, { BStepItem, BSteps, BTabItem, BTabs } from '../index'
import { part, stateClass } from '../../test-adapters/parts'

const wrapped = (item: object) =>
    defineComponent({
        components: { Item: item },
        props: { label: String },
        template: '<item :label="label">{{ label }}</item>',
    })

const later = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 5))

const render = async (template: string, data = {}, components = {}) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = createSSRApp({
        components: {
            WrappedTab: wrapped(BTabItem),
            WrappedStep: wrapped(BStepItem),
            ...components,
            AsyncTab: defineAsyncComponent(() => later(wrapped(BTabItem))),
        },
        template,
        data: () => data,
    })
    const html = await renderToString(app.use(Buefy))
    expect(warn.mock.calls).toEqual([])
    warn.mockRestore()
    return new JSDOM(html).window.document
}

const text = (el: Element) => el.textContent!.trim()
const isShown = (el: Element) => (el as HTMLElement).style.display !== 'none'

const selected = [part('tabs.item', 'selected'), part('steps.item', 'selected')].join()
/** The labels of the buttons, the active one, and the content that is shown. */
const summary = (root: ParentNode) => ({
    buttons: Array.from(root.querySelectorAll('nav li'), text),
    active: Array.from(root.querySelectorAll(selected), text),
    shown: Array.from(root.querySelectorAll('section > div')).filter(isShown).map(text),
})

const kinds = [
    ['tabs', 'b-tabs', 'b-tab-item', 'wrapped-tab'],
    ['steps', 'b-steps', 'b-step-item', 'wrapped-step'],
]

describe.each(kinds)('%s on a server', (_, parent, item, wrapper) => {
    const abc = `<${item} label="A">A</${item}><${item} label="B">B</${item}><${item} label="C">C</${item}>`

    it('renders the buttons and the first content', async () => {
        const html = await render(`<${parent}>${abc}</${parent}>`)
        expect(summary(html)).toEqual({ buttons: ['A', 'B', 'C'], active: ['A'], shown: ['A'] })
    })

    it.each([
        [1, 'B'],
        [2, 'C'],
        [9, 'C'],
    ])('activates the item with index %i', async (index, active) => {
        const html = await render(`<${parent} :model-value="${index}">${abc}</${parent}>`)
        expect(summary(html)).toEqual({
            buttons: ['A', 'B', 'C'],
            active: [active],
            shown: [active],
        })
    })

    it('activates the item with a value', async () => {
        const html = await render(
            `<${parent} model-value="b"><${item} value="a" label="A">A</${item}><${item} value="b" label="B">B</${item}></${parent}>`,
        )
        expect(summary(html)).toEqual({ buttons: ['A', 'B'], active: ['B'], shown: ['B'] })
    })

    it('renders only the active content with destroy-on-hide', async () => {
        const html = await render(`<${parent} :model-value="1" destroy-on-hide>${abc}</${parent}>`)
        expect(html.querySelectorAll('section > div')).toHaveLength(1)
        expect(summary(html).shown).toEqual(['B'])
    })

    it('supports v-if, v-for and components around an item', async () => {
        const html = await render(
            `<${parent} :model-value="2"><${item} v-if="false" label="No" /><${item} v-for="l in list" :key="l" :label="l">{{ l }}</${item}><${wrapper} label="W" /></${parent}>`,
            { list: ['A', 'B'] },
        )
        expect(summary(html)).toEqual({ buttons: ['A', 'B', 'W'], active: ['W'], shown: ['W'] })
    })

    it('sorts by order', async () => {
        const html = await render(
            `<${parent}><${item} :order="2" label="A">A</${item}><${item} :order="1" label="B">B</${item}></${parent}>`,
        )
        expect(summary(html)).toEqual({ buttons: ['B', 'A'], active: ['B'], shown: ['B'] })
    })

    it('hides invisible items', async () => {
        const html = await render(
            `<${parent}><${item} label="A">A</${item}><${item} label="B" :visible="false">B</${item}></${parent}>`,
        )
        expect(Array.from(html.querySelectorAll('nav li'), isShown)).toEqual([true, false])
    })

    it('keeps instances apart, also nested ones', async () => {
        const html = await render(
            `<div><${parent} id="one" :model-value="1">${abc}</${parent}><${parent} id="two"><${item} label="X"><${parent} id="in" :model-value="2">${abc}</${parent}></${item}></${parent}></div>`,
        )
        expect(summary(html.querySelector('#one')!).active).toEqual(['B'])
        expect(summary(html.querySelector('#in')!)).toEqual({
            buttons: ['A', 'B', 'C'],
            active: ['C'],
            shown: ['C'],
        })
    })

    it('shares nothing between requests', async () => {
        const template = `<${parent} :model-value="index"><${item} v-for="l in list" :key="l" :label="l">{{ l }}</${item}></${parent}>`
        const [first, second] = await Promise.all([
            render(template, { index: 1, list: ['A', 'B'] }),
            render(template, { index: 0, list: ['C'] }),
        ])
        expect(summary(first)).toEqual({ buttons: ['A', 'B'], active: ['B'], shown: ['B'] })
        expect(summary(second)).toEqual({ buttons: ['C'], active: ['C'], shown: ['C'] })
    })
})

describe('tabs on a server', () => {
    it('renders the header slot and disabled tabs', async () => {
        const html = await render(
            `<b-tabs><b-tab-item><template #header><b>Bold</b></template></b-tab-item><b-tab-item label="B" disabled /></b-tabs>`,
        )
        expect(html.querySelector('a[role=tab] b')!.textContent).toBe('Bold')
        expect(html.querySelectorAll('li')[1].className).toContain(
            stateClass('tabs.item', 'disabled'),
        )
    })

    it('only renders ids that are the same in the browser', async () => {
        const html = await render(
            `<b-tabs><b-tab-item value="a" label="A" /><b-tab-item label="B" /></b-tabs>`,
        )
        const [a, b] = html.querySelectorAll('[role=tab]')
        expect([a.id, a.getAttribute('aria-controls')]).toEqual(['a-label', 'a-content'])
        expect([b.id, b.getAttribute('aria-controls')]).toEqual(['', null])
    })

    // its button can't be known in time, so it waits for the browser as a whole
    it('leaves out the button and the content of an item that loads later', async () => {
        const html = await render(
            `<b-tabs :model-value="2"><b-tab-item label="A">A</b-tab-item><b-tab-item label="B">B</b-tab-item><async-tab label="C" /></b-tabs>`,
        )
        expect(summary(html)).toEqual({ buttons: ['A', 'B'], active: ['B'], shown: ['B'] })
    })
})

describe('steps on a server', () => {
    it('knows whether there is a previous and a next step', async () => {
        const steps = '<b-step-item label="A" /><b-step-item label="B" />'
        const html = await render(`<b-steps :model-value="1">${steps}</b-steps>`)
        const disabled = (name: 'previous' | 'next') =>
            html
                .querySelector(part('steps.navigation-button', `direction:${name}`))!
                .getAttribute('aria-disabled')
        expect([disabled('previous'), disabled('next')]).toEqual([null, 'true'])
        expect(html.querySelector('li')!.className).toContain(stateClass('steps.item', 'completed'))
    })
})

// an app can extend these with a template of its own, which has no BTabbedButtons. Content
// without buttons would be new there. tabs-hydration.spec.ts tests a list below the items
it.each([
    ['tabs', BTabs, 'b-tab-item'],
    ['steps', BSteps, 'b-step-item'],
])(
    'shows no content with a template that has no BTabbedButtons, for %s',
    async (_, parent, item) => {
        const own = {
            extends: parent,
            template: `<div><section><slot /></section></div>`,
            // or the server would use the one of the parent
            render: undefined,
        }
        const html = await render(
            `<own :model-value="0"><${item} label="A">A</${item}></own>`,
            {},
            { Own: own },
        )
        expect(html.querySelectorAll('section > div')).toHaveLength(1)
        expect(summary(html).shown).toEqual([])
    },
)
