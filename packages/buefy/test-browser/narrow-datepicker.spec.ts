import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'

import { mount } from './mount'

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
        expect(width('.dropdown-content')).toBeLessThanOrEqual(width('#box'))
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
    expect(width('.dropdown-menu')).toBeGreaterThan(350)
})
