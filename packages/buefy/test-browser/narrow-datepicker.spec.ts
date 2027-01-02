import { page } from 'vitest/browser'
import { afterEach, describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import { part } from '../test-adapters/parts'

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const settle = () => new Promise((resolve) => setTimeout(resolve, 50))
const date = new Date(2026, 8, 16)

afterEach(async () => {
    document.documentElement.dir = ''
    await page.viewport(1200, 800)
})

/** The parts of the calendar that stick out of the box, and texts that don't fit into their cell. */
const cutOff = (box: Element) => {
    const { left, right } = box.getBoundingClientRect()
    const parts =
        '.datepicker-cell, .pagination-previous, .pagination-next, select, .level-item > *'
    return [...box.querySelectorAll(parts)]
        .filter((part) => {
            const rect = part.getBoundingClientRect()
            const text = part.matches('.datepicker-cell') && (part.querySelector('span') ?? part)
            const isOut = rect.width > 0 && (rect.left < left - 0.5 || rect.right > right + 0.5)
            if (!text || !text.textContent) return isOut
            const range = document.createRange()
            range.selectNodeContents(text)
            const { left: start, right: end } = range.getBoundingClientRect()
            return isOut || start < rect.left - 0.5 || end > rect.right + 0.5
        })
        .map((part) => part.textContent!.trim().slice(0, 20) || part.className)
}
const width = (selector: string) => find(selector).getBoundingClientRect().width

describe.each(['ltr', 'rtl'])('an inline datepicker, %s', (dir) => {
    it.each([
        [320, ''],
        [360, ''],
        [390, ''],
        [320, 'show-week-number'],
        [360, 'show-week-number'],
        [320, 'type="month"'],
        [360, 'size="is-large"'],
    ])('fits into its box at %ipx %s', async (viewport, attributes) => {
        document.documentElement.dir = dir
        await page.viewport(viewport, 800)
        mount(
            `<div id="box" style="margin: 16px">
                <b-datepicker inline :model-value="date" ${attributes} />
            </div>`,
            { date },
        )
        await settle()
        expect(cutOff(find('#box'))).toEqual([])
        expect(width(part('dropdown.content'))).toBeLessThanOrEqual(width('#box'))
    })

    it('fits into a narrower box that is a container', async () => {
        document.documentElement.dir = dir
        await page.viewport(390, 800)
        mount(
            '<div id="box" style="width: 280px; container-type: inline-size"><b-datepicker inline :model-value="date" /></div>',
            { date },
        )
        await settle()
        expect(cutOff(find('#box'))).toEqual([])
    })
})

it.each([390, 768, 1366])('keeps the room in the cells at %ipx', async (viewport) => {
    await page.viewport(viewport, 800)
    mount('<div style="padding: 16px"><b-datepicker inline :model-value="date" /></div>', { date })
    await settle()
    const cell = find('.datepicker-body .datepicker-cell')
    const range = document.createRange()
    // the widest text of its column
    const column = [...document.querySelectorAll('.datepicker-cell:first-child span')].map(
        (span) => {
            range.selectNodeContents(span)
            return range.getBoundingClientRect().width
        },
    )
    expect(cell.getBoundingClientRect().width).toBeCloseTo(Math.max(...column) + 24, 0)
})

it('does not get narrower next to a text on a wide screen', async () => {
    await page.viewport(1024, 800)
    mount(
        `<div style="display: flex; width: 700px">
            <b-datepicker inline :model-value="date" />
            <p>${'A long text next to it. '.repeat(40)}</p>
        </div>`,
        { date },
    )
    await settle()
    expect(width(part('dropdown.menu'))).toBeGreaterThan(350)
})

describe.each(['ltr', 'rtl'])('an open datepicker, %s', (dir) => {
    const slots = `
        <template #left><b-button>Now</b-button></template>
        <template #right><b-button>Clear</b-button></template>`

    it.each([
        [320, 'b-datepicker', ''],
        [360, 'b-datepicker', ''],
        [320, 'b-datepicker', 'append-to-body'],
        [320, 'b-datepicker', 'show-week-number'],
        [320, 'b-datepicker', 'type="month"'],
        [320, 'b-datetimepicker', ''],
        [360, 'b-datetimepicker', ''],
        [390, 'b-datetimepicker', ''],
    ])('shows everything at %ipx: %s %s', async (viewport, component, attributes) => {
        document.documentElement.dir = dir
        await page.viewport(viewport, 800)
        mount(
            `<${component} :mobile-native="false" :model-value="date" ${attributes}>
                ${component === 'b-datetimepicker' ? slots : ''}
            </${component}>`,
            { date },
        )
        find('input').click()
        await settle()
        const menu = find(part('dropdown.menu'))
        expect(menu.getBoundingClientRect().width).toBe(viewport - 40)
        expect(cutOff(menu)).toEqual([])
        expect(menu.scrollWidth).toBeLessThanOrEqual(menu.clientWidth)
    })
})

it('keeps its width in a narrow field on a wide screen', async () => {
    await page.viewport(1024, 800)
    mount('<div style="width: 150px"><b-datepicker :model-value="date" /></div>', { date })
    find('input').click()
    await settle()
    expect(width(part('dropdown.menu'))).toBeGreaterThan(350)
})

describe.each([
    ['inline', 'inline'],
    ['open', ':mobile-native="false"'],
])('the look that an app gives an %s calendar', (_, attributes) => {
    const style = (css: string) => {
        const element = document.createElement('style')
        element.textContent = css
        document.head.append(element)
        onTestFinished(() => element.remove())
    }
    const setup = async (viewport: number, more = '') => {
        await page.viewport(viewport, 800)
        mount(`<div id="box"><b-datepicker ${attributes} ${more} :model-value="date" /></div>`, {
            date,
        })
        if (attributes !== 'inline') find('input').click()
        await settle()
    }
    const day = (number: number) =>
        [...document.querySelectorAll<HTMLElement>('.is-selectable.datepicker-cell')].find(
            (cell) => cell.textContent!.trim() === `${number}`,
        )!

    it('chooses the day at the pointer with a smaller padding', async () => {
        style('.datepicker .datepicker-table .datepicker-cell { padding: 0; width: 40px }')
        await setup(390)
        for (const number of [9, 10]) {
            const { left, right, top, height } = day(number).getBoundingClientRect()
            for (const x of [left + 2, (left + right) / 2, right - 2]) {
                const target = document.elementFromPoint(x, top + height / 2)!
                expect(target.closest('.datepicker-cell')).toBe(day(number))
            }
        }
    })

    it.each([390, 480])('keeps the size of a styled day at %ipx', async (viewport) => {
        style(`.datepicker-cell > span {
            display: inline-block; width: 28px; height: 28px; background: gold }`)
        await setup(viewport)
        const { width: spanWidth } = day(9).querySelector('span')!.getBoundingClientRect()
        expect(spanWidth).toBe(28)
        expect(day(9).getBoundingClientRect().width).toBeCloseTo(52, 0)
    })

    it('does not make the background of a day wider', async () => {
        style('.datepicker-cell > span { background: gold }')
        await setup(320)
        expect(day(9).querySelector('span')!.getBoundingClientRect().width).toBeLessThan(12)
    })

    it('keeps the width of the months', async () => {
        style(`.datepicker .datepicker-table .datepicker-body .datepicker-months { width: 20rem }`)
        await setup(480, 'type="month"')
        expect(width('.datepicker-months')).toBe(320)
    })

    it.each([320, 390, 480])('keeps the size of short months at %ipx', async (viewport) => {
        await setup(viewport, `type="month" :month-names="'1,2,3,4,5,6,7,8,9,10,11,12'.split(',')"`)
        const cells = [...document.querySelectorAll('.datepicker-months .datepicker-cell')]
        const tops = new Set(cells.map((cell) => cell.getBoundingClientRect().top))
        expect(tops.size).toBe(4)
        expect(cells[0].getBoundingClientRect().width).toBeGreaterThan(viewport > 320 ? 90 : 75)
    })
})

it.each([360, 480])('keeps its width beside a long text at %ipx', async (viewport) => {
    await page.viewport(viewport, 800)
    mount(
        `<div style="display: flex">
            <b-datepicker inline :model-value="date" />
            <p>${'Some text beside it. '.repeat(40)}</p>
        </div>`,
        { date },
    )
    await settle()
    expect(width(part('dropdown.menu'))).toBeGreaterThan(300)
})
