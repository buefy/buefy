import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { part } from '../test-adapters/parts'
import { mount } from './mount'
import './no-animations.css'

/** The box of the text of a header, without the room around it. */
const textBox = (header: Element) => {
    const range = document.createRange()
    const wrap = header.querySelector(part('table.header-content'))!
    const text = Array.from(wrap.childNodes).find((node) => node.textContent!.trim())!
    range.selectNodeContents(text)
    return range.getBoundingClientRect()
}
const headers = () => Array.from(document.querySelectorAll('thead th'))
const widths = () => headers().map((header) => header.getBoundingClientRect().width)
/** The biggest change of a width. Browsers round to a fraction of a pixel. */
const jump = (before: number[]) =>
    Math.max(...widths().map((width, i) => Math.abs(width - before[i])))
const sort = async (header: Element) => {
    header.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
}

/** The space between the text and what shows the order. Negative if one covers the other. */
const gap = (header: Element) => {
    const text = textBox(header)
    const icon = header.querySelector(part('table.sort-icon'))!.getBoundingClientRect()
    return Math.max(text.left - icon.right, icon.left - text.right)
}

const mountTable = (width: number, attributes: string, columns: string) =>
    mount(
        `<div style="width: ${width}px">
            <b-table :data="[{ a: 1, b: 2, c: 3 }]" :mobile-cards="false" ${attributes}>
                ${columns}
            </b-table>
        </div>`,
    )
const column = (field: string, label: string, attributes: string) =>
    `<b-table-column field="${field}" label="${label}" sortable ${attributes} v-slot="{ row }">
        {{ row.${field} }}
    </b-table-column>`
const kinds = {
    text: '',
    numeric: 'numeric',
    centered: 'centered',
    'text with a narrow width': 'width="30"',
    'numeric with a narrow width': 'numeric width="30"',
    sticky: 'sticky width="100"',
}

describe.each(['ltr', 'rtl'])('the arrow of a sorted column, in a %s page', (dir) => {
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    describe.each([
        ['one column', ''],
        ['a big arrow', 'sort-icon-size="is-medium"'],
    ])('with %s', (_name, attributes) => {
        it.each(Object.entries(kinds))('leaves the text free: %s', async (_kind, kind) => {
            document.documentElement.dir = dir
            // as narrow as the table can get
            mountTable(
                50,
                attributes,
                column('a', 'Rating', kind) + column('b', 'Name', kind) + column('c', 'No.', kind),
            )
            const before = widths()
            for (const header of headers()) {
                await sort(header)
                expect(gap(header)).toBeGreaterThanOrEqual(4)
                expect(jump(before)).toBeLessThan(0.1)
                await sort(header)
                expect(gap(header)).toBeGreaterThanOrEqual(4)
                expect(jump(before)).toBeLessThan(0.1)
            }
        })
    })

    it('does not make a sticky column wider than the next one expects', () => {
        document.documentElement.dir = dir
        const sticky = (attributes: string) =>
            `<b-table-column label="Quantity" sticky width="60" ${attributes} v-slot>1</b-table-column>`
        mountTable(50, '', sticky('') + sticky('sortable') + sticky('sortable numeric'))
        const [plain] = widths()
        expect(jump([plain, plain, plain])).toBeLessThan(0.1)
    })

    it('takes no room with sort-multiple, where it is beside the text', () => {
        document.documentElement.dir = dir
        const columns = (attributes: string) =>
            ['', 'numeric', 'centered']
                .map(
                    (kind) =>
                        `<b-table-column field="a" label="Rating" ${kind} ${attributes} v-slot>1</b-table-column>`,
                )
                .join('')
        mountTable(50, 'sort-multiple', columns('') + columns('sortable'))
        const plain = widths().slice(0, 3)
        expect(jump([...plain, ...plain])).toBeLessThan(0.1)
    })

    it('stays at the edge of a wide column, and the text where it is', async () => {
        document.documentElement.dir = dir
        mountTable(
            900,
            '',
            column('a', 'Text', 'width="300px"') +
                column('b', 'Number', 'numeric width="300px"') +
                column('c', 'Middle', 'centered width="300px"'),
        )
        const [text, numeric, centered] = headers()
        const edges = (header: Element) => {
            const wrap = header.querySelector(part('table.header-content'))!.getBoundingClientRect()
            const icon = header.querySelector(part('table.sort-icon'))!.getBoundingClientRect()
            const label = textBox(header)
            const round = (value: number) => Math.round(value)
            return {
                textLeft: round(label.left - wrap.left),
                textRight: round(wrap.right - label.right),
                iconLeft: round(icon.left - wrap.left),
                iconRight: round(wrap.right - icon.right),
            }
        }
        expect(edges(text)).toMatchObject(
            dir === 'ltr' ? { textLeft: 0, iconRight: 0 } : { textRight: 0, iconLeft: 0 },
        )
        expect(edges(numeric)).toMatchObject({ textRight: 0, iconLeft: 0 })
        const middle = edges(centered)
        expect(Math.abs(middle.textLeft - middle.textRight)).toBeLessThanOrEqual(1)
        expect(middle).toMatchObject(dir === 'ltr' ? { iconRight: 0 } : { iconLeft: 0 })
    })
})
