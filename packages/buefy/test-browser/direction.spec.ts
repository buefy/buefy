import { userEvent } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { isMirrored } from '../src/utils/direction'
import { mount } from './mount'
import { part } from '../test-adapters/parts'

const root = document.documentElement
const language = root.lang

afterEach(() => {
    root.removeAttribute('dir')
    root.lang = language
})

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!

/** Whether a slider goes from right to left, in the styles and in the scripts. */
const mirrored = () => {
    const track = find('.b-slider-track')
    const { left, width } = track.getBoundingClientRect()
    const thumb = find('.b-slider-thumb-wrapper').getBoundingClientRect()
    return {
        styles: thumb.left + thumb.width / 2 > left + width / 2,
        scripts: isMirrored(track),
    }
}
const slider = `<b-slider :model-value="10" style="width: 400px" />`

// `test-package/` checks that the selector survives a minifier
describe('the direction of a component', () => {
    it.each([
        ['', false],
        ['ltr', false],
        ['rtl', true],
        ['RTL', true],
        ['rtl ltr', false],
        ['ltr rtl', true],
        ['rtl rtl', true],
        ['rtl ltr ltr', false],
        ['rtl ltr rtl', true],
        ['ltr rtl ltr', false],
        ['ltr rtl ltr rtl', true],
        ['rtl ltr rtl ltr', false],
    ])('follows the nearest `dir` in "%s"', (path, expected) => {
        const [page, ...parts] = path.split(' ')
        if (page) root.dir = page
        const template = parts.reduceRight(
            (inner, dir) => `<div dir="${dir}">${inner}</div>`,
            slider,
        )
        mount(template)
        expect(mirrored()).toEqual({ styles: expected, scripts: expected })
        // the browser agrees
        expect(getComputedStyle(find('.b-slider')).direction).toBe(expected ? 'rtl' : 'ltr')
    })

    it('follows a `dir` on the component itself', () => {
        root.dir = 'rtl'
        mount(`<b-slider :model-value="10" style="width: 400px" dir="ltr" />`)
        expect(mirrored()).toEqual({ styles: false, scripts: false })
    })

    it.each([
        ['ar', '', false],
        ['ar', 'ltr', false],
        ['en', 'rtl', true],
    ])('does not depend on the language, with lang="%s" and dir="%s"', (lang, dir, expected) => {
        root.lang = lang
        if (dir) root.dir = dir
        mount(slider)
        expect(mirrored()).toEqual({ styles: expected, scripts: expected })
    })

    it('follows changes', async () => {
        const state = mount(`<div :dir="state.own">${slider}</div>`, {
            own: undefined as string | undefined,
        })
        const both = (value: boolean) => ({ styles: value, scripts: value })
        expect(mirrored()).toEqual(both(false))
        root.dir = 'rtl'
        expect(mirrored()).toEqual(both(true))
        state.own = 'ltr'
        await nextTick()
        expect(mirrored()).toEqual(both(false))
        root.dir = 'ltr'
        state.own = 'rtl'
        await nextTick()
        expect(mirrored()).toEqual(both(true))
    })

    it.each([
        ['rtl', 'ltr', false],
        ['ltr', 'rtl', true],
    ])('slides a switch in a %s page with a part in %s', async (page, own, expected) => {
        root.dir = page
        mount(`<div dir="${own}"><b-switch :model-value="true" /></div>`)
        await nextTick()
        const { transform } = getComputedStyle(find(`${part('switch.check')}`), '::before')
        expect(new DOMMatrix(transform).e < 0).toBe(expected)
    })
})

// Only the browser knows the direction of `dir="auto"`, or of what is around a shadow root.
// The order of tabs, days and nodes follows it, and so do their keys. The styles can't.
describe.each([
    ['right-to-left text in dir="auto"', 'ltr', '<div dir="auto"><p>שלום</p>', 'rtl', false],
    ['left-to-right text in dir="auto"', 'rtl', '<div dir="auto"><p>Hello</p>', 'ltr', true],
    ['a shadow root in a right-to-left page', 'rtl', '<div class="in-shadow">', 'rtl', false],
])('%s', (_name, page, start, direction, isMirroredThere) => {
    let scope: Document | ShadowRoot = document
    const inside = (selector: string) => scope.querySelector<HTMLElement>(selector)!

    const show = async (template: string, data = {}) => {
        root.dir = page
        const state = mount(`<div>${start}${template}</div></div>`, data)
        await nextTick()
        scope = document
        const content = find('.in-shadow')
        if (content) {
            const host = document.createElement('div')
            content.replaceWith(host)
            scope = host.attachShadow({ mode: 'open' })
            const styles = Array.from(document.querySelectorAll('style'), (style) =>
                style.cloneNode(true),
            )
            scope.append(...styles, content)
        }
        return state
    }
    /** Presses a key, and tells how far the focus moves to the right. */
    const press = async (key: string) => {
        const before = scope.activeElement!.getBoundingClientRect().left
        await userEvent.keyboard(`{${key}}`)
        await nextTick()
        return scope.activeElement!.getBoundingClientRect().left - before
    }

    it('moves to the tab on the side of the arrow key', async () => {
        await show(`<b-tabs><b-tab-item v-for="i in 3" :key="i" :label="'Tab ' + i" /></b-tabs>`)
        const tabs = scope.querySelectorAll<HTMLElement>('[role="tab"]')
        expect(tabs[0].getBoundingClientRect().left > tabs[1].getBoundingClientRect().left).toBe(
            direction === 'rtl',
        )
        tabs[1].focus()
        expect(await press('ArrowRight')).toBeGreaterThan(0)
        expect(await press('ArrowLeft')).toBeLessThan(0)
    })

    it.each([
        ['day', undefined, new Date(2026, 5, 17)],
        ['month', 'month', new Date(2026, 4, 1)],
    ] as const)('moves to the %s on the side of the arrow key', async (name, type, date) => {
        await show(`<b-datepicker inline :type="state.type" :model-value="state.date" />`, {
            type,
            date,
        })
        inside(part(`datepicker.${name}`, 'selected')).focus()
        expect(await press('ArrowRight')).toBeGreaterThan(0)
        expect(await press('ArrowLeft')).toBeLessThan(0)
    })

    it('has the icon of a closed node of a tree as the styles have it', async () => {
        await show(`<b-tree :data="state.nodes" />`, {
            nodes: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }],
        })
        const { transform } = getComputedStyle(inside(`.b-tree-node-toggle ${part('icon')} > *`))
        expect(new DOMMatrix(transform).a).toBe(isMirroredThere ? -1 : 1)
    })

    it('opens a node of a tree with the key towards its children', async () => {
        await show(`<b-tree :data="state.nodes" />`, {
            nodes: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }],
        })
        const [open, close] =
            direction === 'ltr' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight']
        const node = inside('.b-tree-node')
        node.focus()
        await userEvent.keyboard(`{${close}}`)
        expect(node.getAttribute('aria-expanded')).toBe('false')
        await userEvent.keyboard(`{${open}}`)
        expect(node.getAttribute('aria-expanded')).toBe('true')
    })

    it('keeps the thumb of a slider under the pointer', async () => {
        const state = await show(
            `<b-slider v-model="state.value" style="width: 400px" :tooltip="false" />`,
            { value: 50 },
        )
        const track = inside('.b-slider-track')
        const { left, width } = track.getBoundingClientRect()
        const clientX = left + width / 10
        track.dispatchEvent(new MouseEvent('click', { clientX, bubbles: true }))
        await nextTick()
        expect(state).toEqual({ value: isMirroredThere ? 90 : 10 })
        const thumb = inside('.b-slider-thumb-wrapper').getBoundingClientRect()
        expect(thumb.left + thumb.width / 2).toBeCloseTo(clientX, 0)
    })
})
