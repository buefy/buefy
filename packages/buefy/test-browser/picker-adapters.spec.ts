import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'

import { defineCssAdapter } from '../src'
import type { CssAdapterFunction } from '../src'
import { mount } from './mount'
import { addStyle } from './without-classes'
import './no-animations.css'

/*
 * The styles of a picker that find what is in it, such as its selects. An adapter can replace the
 * classes of these and leave the picker itself to Bulma, or replace all of them.
 */

const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
const settle = () => new Promise((resolve) => setTimeout(resolve, 50))
const date = new Date(2026, 8, 16, 10, 30)

const isPicker = /^(date|datetime|time|color|clock)picker/
/** Places and borders, as a CSS framework has them for controls. */
const controls = `
    .row { display: flex }
    .select { width: 100%; border: 1px solid red; padding: 6px 36px 6px 12px }
    .number { width: 100%; border: 1px solid red }`
const names: Record<string, string> = {
    'field.group': 'row',
    select: 'own-select select-look',
    input: 'number',
}
/** Leaves the parts of the pickers as they are. */
const partly: CssAdapterFunction = ({ name }) =>
    isPicker.test(name) ? undefined : (names[name] ?? '')
const fully: CssAdapterFunction = ({ name }) => names[name] ?? ''
/** Knows the field of a time, but not the selects in it. */
const withoutSelects: CssAdapterFunction = (part) =>
    part.name === 'timepicker.fields'
        ? 'row'
        : part.name === 'timepicker.select'
          ? undefined
          : fully(part)
const adapters = [
    ['the parts of other components', partly],
    ['all parts', fully],
    ['all parts but the selects of a time', withoutSelects],
] as const

const show = (template: string, adapter: CssAdapterFunction, dir = 'ltr') => {
    document.documentElement.dir = dir
    addStyle(controls.replace('.select ', '.select-look '))
    mount(template, { date }, { cssAdapter: defineCssAdapter(adapter) })
    return settle()
}

afterEach(async () => {
    document.documentElement.dir = ''
    await page.viewport(1200, 800)
})

describe.each(adapters)('an adapter for %s', (_, adapter) => {
    it.each([
        ['ltr', '', ['hour', 'minute', 'period']],
        ['rtl', '', ['period', 'hour', 'minute']],
        ['rtl', 'enable-seconds', ['period', 'hour', 'minute', 'second']],
        ['rtl', 'hour-format="24"', ['hour', 'minute']],
        ['rtl', 'enable-seconds hour-format="24"', ['hour', 'minute', 'second']],
    ])('keeps the order of a time in a %s page %s', async (dir, attributes, order) => {
        await show(
            `<b-timepicker inline hour-format="12" :model-value="date" ${attributes} />`.replace(
                /hour-format="12"(?=.*hour-format)/,
                '',
            ),
            adapter,
            dir,
        )
        const selects = all('select')
        const units = ['hour', 'minute', ...(attributes.includes('seconds') ? ['second'] : [])]
        if (!attributes.includes('24')) units.push('period')
        const left = (select: HTMLElement) => select.getBoundingClientRect().left
        const fromLeft = [...selects].sort((a, b) => left(a) - left(b))
        expect(fromLeft.map((select) => units[selects.indexOf(select)])).toEqual(order)
    })

    it.each(['ltr', 'rtl'])('has arrows that point outwards in a %s page', async (dir) => {
        await show(
            `<b-datepicker inline :model-value="date" icon-prev="chevron-left" icon-next="chevron-right" />`,
            adapter,
            dir,
        )
        const transforms = all('[role="button"] .mdi').map(
            (icon) => getComputedStyle(icon).transform,
        )
        const expected = dir === 'rtl' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none'
        expect(transforms).toEqual([expected, expected])
    })

    it('turns the triangle of a colorpicker around its middle', async () => {
        await show('<b-colorpicker inline model-value="#00ff00" />', adapter)
        // only groups turn, and WebKit has another origin for the `foreignObject` in them
        const groups = all('svg g')
        expect(groups).toHaveLength(3)
        for (const group of groups) {
            const origin = getComputedStyle(group).transformOrigin.split(' ')
            expect(origin[0]).toBe(origin[1])
            expect(origin[0]).not.toBe('0px')
        }
    })
})

describe('an adapter that leaves the pickers to Bulma', () => {
    it('shows no border around the selects of a time', async () => {
        await show('<b-timepicker inline :model-value="date" />', partly)
        for (const select of all('select')) {
            expect(getComputedStyle(select).borderTopWidth).toBe('0px')
        }
    })

    it.each([320, 360])('fits a calendar into a box at %ipx', async (viewport) => {
        await page.viewport(viewport, 800)
        await show(
            '<div id="box" style="margin: 16px"><b-datepicker inline :model-value="date" /></div>',
            partly,
        )
        const box = all('#box')[0].getBoundingClientRect()
        const wide = all('#box .datepicker *').filter(
            (element) => element.getBoundingClientRect().right > box.right + 0.5,
        )
        expect(wide.map((element) => element.outerHTML.slice(0, 80))).toEqual([])
    })

    it('has narrow number fields in an inline colorpicker', async () => {
        await show('<b-colorpicker inline model-value="#ff8800" />', partly)
        const widths = all('input[type="number"]').map((input) => input.offsetWidth)
        expect(widths).toEqual([42, 42, 42])
    })
})
