import { page } from 'vitest/browser'
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { nextTick } from 'vue'

import { mount } from './mount'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const box = (selector: string) => find(selector).getBoundingClientRect()

// Each test runs in both directions with mirrored expectations, so a rule that
// only works in one of them fails.
describe.each(['ltr', 'rtl'] as const)('in a %s page', (dir) => {
    const [start, end] = dir === 'ltr' ? (['Left', 'Right'] as const) : (['Right', 'Left'] as const)

    beforeEach(() => {
        document.documentElement.dir = dir
    })
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    /** The space between the start edges of two boxes, in reading direction. */
    const indent = (outer: DOMRect, inner: DOMRect) =>
        dir === 'ltr' ? inner.left - outer.left : outer.right - inner.right

    it('has even spaces around the fields of a timepicker', () => {
        mount(`<b-timepicker inline />`)
        const { paddingLeft, paddingRight } = getComputedStyle(find('.timepicker select'))
        expect(paddingLeft).toBe(paddingRight)
        expect(parseFloat(paddingLeft)).toBeLessThan(20)
    })

    /** The texts of the elements, in the order in which they are on the screen. */
    const fromLeft = (selector: string) =>
        Array.from(document.querySelectorAll<HTMLElement>(selector), (element) => ({
            left: element.getBoundingClientRect().left,
            text:
                element instanceof HTMLSelectElement
                    ? element.selectedOptions[0].text.trim()
                    : element.textContent!.trim(),
        }))
            .sort((a, b) => a.left - b.left)
            .map(({ text }) => text)
    const time = new Date(2026, 0, 1, 10, 30, 5)
    // AM and PM are at the end of the line, which is on the left in a right-to-left page
    const withAm = (...parts: string[]) => (dir === 'ltr' ? [...parts, 'AM'] : ['AM', ...parts])

    it.each([
        ['24', false, ['10', '30']],
        ['24', true, ['10', '30', '05']],
        ['12', false, withAm('10', '30')],
        ['12', true, withAm('10', '30', '05')],
    ] as const)(
        'shows hours first, with %s hours and seconds: %s',
        async (format, seconds, order) => {
            mount(
                `<div class="alone">
                <b-timepicker inline v-model="state.time" v-bind="state.props" />
            </div>
            <div class="with-date">
                <b-datetimepicker inline v-model="state.time" :timepicker="state.props" />
            </div>`,
                { time, props: { hourFormat: format, enableSeconds: seconds } },
            )
            try {
                for (const width of [1200, 400]) {
                    await page.viewport(width, 800)
                    expect(fromLeft('.alone select')).toEqual(order)
                    expect(fromLeft('.with-date .timepicker select')).toEqual(order)
                }
            } finally {
                await page.viewport(1200, 800)
            }
        },
    )

    it('shows hours first in the menu of a timepicker', async () => {
        mount(`<b-timepicker v-model="state.time" hour-format="12" />`, { time })
        await page.getByRole('textbox').click()
        await expect.element(page.getByRole('combobox').first()).toBeVisible()
        expect(fromLeft('.timepicker select')).toEqual(withAm('10', '30'))
    })

    it('shows hours first in a clockpicker', () => {
        mount(`<b-clockpicker inline v-model="state.time" hour-format="12" />`, { time })
        expect(fromLeft('.b-clockpicker-header .b-clockpicker-time > span')).toEqual([
            '10',
            ':',
            '30',
        ])
        const timeIsFirst =
            box('.b-clockpicker-header .b-clockpicker-time').left <
            box('.b-clockpicker-header .b-clockpicker-period').left
        expect(timeIsFirst).toBe(dir === 'ltr')
    })

    it.each([
        ['a field', ['', '']],
        // it has the same structure as the fields of the picker
        [
            'a field in a dropdown',
            ['<b-dropdown inline><b-dropdown-item custom>', '</b-dropdown-item></b-dropdown>'],
        ],
    ])('keeps the direction of %s that an app puts in a timepicker', (_name, [before, after]) => {
        mount(
            `<b-timepicker inline v-model="state.time">
                ${before}<b-field grouped>
                    <p class="control own">A</p><p class="control own">B</p>
                    <p class="control own">C</p><p class="control own">D</p>
                </b-field>${after}
            </b-timepicker>`,
            { time },
        )
        const order = ['A', 'B', 'C', 'D']
        expect(fromLeft('.own')).toEqual(dir === 'ltr' ? order : order.reverse())
    })

    it.each(['', 'ltr', 'rtl', 'auto'])('keeps two dropdowns apart, with dir="%s"', (own) => {
        mount(
            `<div style="display: flex">
                <b-dropdown><template #trigger>One</template></b-dropdown>
                <b-dropdown :dir="state.own || undefined"><template #trigger>Two</template></b-dropdown>
            </div>`,
            { own },
        )
        const [one, two] = Array.from(document.querySelectorAll('.dropdown'), (dropdown) =>
            dropdown.getBoundingClientRect(),
        )
        expect(indent(one, two) - one.width).toBeCloseTo(8)
    })

    it.each(['', 'ltr', 'rtl', 'auto'])('keeps two tags apart, with dir="%s"', (own) => {
        mount(
            `<div style="display: flex">
                <b-tag attached closable :dir="state.own || undefined">One</b-tag>
                <b-tag attached closable>Two</b-tag>
            </div>`,
            { own },
        )
        const [one, two] = Array.from(document.querySelectorAll('.inline-tags'), (tags) =>
            tags.getBoundingClientRect(),
        )
        expect(indent(one, two) - one.width).toBeCloseTo(8)
    })

    // `is-right` puts the name before the button
    it.each([
        ['', '', end],
        ['', 'ltr', end],
        ['', 'rtl', end],
        ['is-right', '', start],
        ['is-right', 'ltr', start],
        ['is-right', 'rtl', start],
    ] as const)(
        'rounds the outer side of a file name, with "%s" and dir="%s"',
        (type, own, outer) => {
            mount(
                `<div class="file has-name" :class="state.type">
                <b-upload class="file-label" rounded>
                    <span class="file-cta">Upload</span>
                    <span class="file-name" :dir="state.own || undefined">photo.png</span>
                </b-upload>
            </div>`,
                { type, own },
            )
            const inner = outer === 'Left' ? 'Right' : 'Left'
            const style = getComputedStyle(find('.file-name'))
            // the name is on the side that gets round
            const button = box('.file-cta')
            const name = box('.file-name')
            expect(name.left < button.left).toBe(outer === 'Left')
            for (const edge of ['Top', 'Bottom'] as const) {
                expect(parseFloat(style[`border${edge}${outer}Radius`])).toBeGreaterThan(100)
                expect(parseFloat(style[`border${edge}${inner}Radius`])).toBeLessThan(10)
            }
        },
    )

    it.each(['is-boxed', 'is-centered is-boxed', 'is-right is-boxed'])(
        'keeps the corners of a rounded upload with %s',
        (type) => {
            mount(
                `<div :class="['file has-name', state.type]">
                <b-upload class="file-label" rounded>
                    <span class="file-cta">Upload</span>
                    <span class="file-name">photo.png</span>
                </b-upload>
            </div>`,
                { type },
            )
            // a boxed upload keeps Bulma's corners
            const style = getComputedStyle(find('.file-name'))
            expect(style.borderTopLeftRadius).toBe('0px')
            expect(style.borderTopRightRadius).toBe('0px')
            expect(parseFloat(style.borderBottomLeftRadius)).toBeLessThan(10)
            expect(parseFloat(style.borderBottomRightRadius)).toBeLessThan(10)
        },
    )

    it.each(['', 'is-right'])('lets an app style the name of an upload, %s', (type) => {
        mount(
            `<component is="style">.upload.is-rounded .file-name { border-radius: 3px }</component>
            <div :class="['file has-name', state.type]">
                <b-upload class="file-label" rounded>
                    <span class="file-cta">Upload</span>
                    <span class="file-name">photo.png</span>
                </b-upload>
            </div>`,
            { type },
        )
        expect(getComputedStyle(find('.file-name')).borderRadius).toBe('3px')
    })

    it('indents the children of a tree node at the start', async () => {
        mount(`<b-tree :data="state.nodes" default-expand-all />`, {
            nodes: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }],
        })
        await expect.element(page.getByText('Child')).toBeVisible()
        const style = getComputedStyle(find('.b-tree-children'))
        expect(parseFloat(style[`padding${start}`])).toBeGreaterThan(0)
        expect(parseFloat(style[`padding${end}`])).toBe(0)
    })

    it('fills the first half of a half star', () => {
        // the tests don't load an icon font, so the icons have no size of their own
        mount(
            `<component is="style">.mdi { width: 24px; height: 24px }</component>
            <b-rate :model-value="0.5" disabled />`,
        )
        const star = box('.rate-item')
        const half = box('.rate-item .is-half')
        expect(half.width).toBeLessThan(star.width)
        expect(indent(star, half)).toBeCloseTo(0)
        // the clipped star has to lie exactly on the full one
        expect(box('.rate-item .is-half > i').left).toBeCloseTo(box('.rate-item .icon').left, 0)
    })

    it('puts the button of a snackbar at its end', async () => {
        mount(`<b-snackbar message="Saved" action-text="Undo" indefinite />`)
        await expect.element(page.getByText('Undo')).toBeVisible()
        const bar = box('.snackbar')
        const action = box('.snackbar .action')
        expect(indent(bar, action)).toBeGreaterThan(bar.width / 2)
    })

    it('rounds the outer corners of a range of days', async () => {
        mount(`<b-datepicker inline range :model-value="state.range" />`, {
            range: [new Date(2024, 4, 14), new Date(2024, 4, 16)],
        })
        const first = getComputedStyle(find('.is-first-selected'))
        const last = getComputedStyle(find('.is-last-selected'))
        expect(first[`borderTop${end}Radius`]).toBe('0px')
        expect(first[`borderTop${start}Radius`]).not.toBe('0px')
        expect(last[`borderTop${start}Radius`]).toBe('0px')
        expect(last[`borderTop${end}Radius`]).not.toBe('0px')
    })

    const rows = [{ name: 'Anna', amount: 5 }]
    const table = `<b-table :data="state.rows" default-sort="name">
        <b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column>
        <b-table-column field="amount" label="Amount" numeric v-slot="{ row }">{{ row.amount }}</b-table-column>
    </b-table>`

    it('puts the sort icon of a table at the end of the header', () => {
        mount(table, { rows })
        const header = box('th .th-wrap')
        const icon = box('th .sort-icon')
        expect(indent(header, icon) + icon.width).toBeCloseTo(header.width, 0)
    })

    it('keeps the label of a numeric column on the right, above the numbers', () => {
        mount(table, { rows })
        const cell = box('th:nth-child(2)')
        const text = document.createRange()
        const nodes = Array.from(find('th:nth-child(2) .th-wrap').childNodes)
        text.selectNodeContents(nodes.find((node) => node.textContent?.trim())!)
        const label = text.getBoundingClientRect()
        expect(label.left - cell.left).toBeGreaterThan(cell.right - label.right)
    })

    it('puts the space of a table card after the label', async () => {
        onTestFinished(() => page.viewport(1200, 800))
        await page.viewport(400, 800)
        mount(table, { rows })
        const label = getComputedStyle(find('td'), '::before')
        expect(parseFloat(label[`padding${end}`])).toBeGreaterThan(0)
        expect(label[`padding${start}`]).toBe('0px')
    })

    it.each([
        ['', start, end],
        ['is-right', end, start],
    ] as const)(
        'rounds the outer side of vertical tabs, with "%s"',
        async (position, outer, inner) => {
            mount(
                `<b-tabs vertical type="is-boxed" :position="state.position || undefined">
                <b-tab-item label="One" /><b-tab-item label="Two" />
            </b-tabs>`,
                { position },
            )
            await nextTick()
            const style = getComputedStyle(find('.tabs li.is-active a'))
            expect(style[`borderBottom${outer}Radius`]).not.toBe('0px')
            expect(style[`borderBottom${inner}Radius`]).toBe('0px')
            // open towards the content
            expect(style[`border${inner}Color`]).toBe('rgba(0, 0, 0, 0)')
            expect(style[`border${outer}Color`]).not.toBe('rgba(0, 0, 0, 0)')
        },
    )

    const steps = `<b-steps :vertical="state.vertical" :label-position="state.label" :has-navigation="false">
        <b-step-item step="1" label="One" /><b-step-item step="2" label="Two" />
    </b-steps>`

    it('draws the line of a step towards the previous step', async () => {
        mount(steps, { vertical: false, label: 'bottom' })
        await nextTick()
        const line = getComputedStyle(find('.step-items .step-item:nth-child(2)'), '::before')
        const step = box('.step-items .step-item:nth-child(2)')
        const offset = dir === 'ltr' ? line.left : line.right
        expect(parseFloat(offset)).toBeCloseTo(-step.width / 2, 0)
        // so that a new color fills the line from the previous step
        expect(line.transform).toBe(dir === 'ltr' ? 'none' : 'matrix(-1, 0, 0, 1, 0, 0)')
    })

    it('keeps the space around the attached tags of a taginput', () => {
        mount(`<b-taginput attached :model-value="['One', 'Two']" />`)
        const style = getComputedStyle(find('.taginput-container .tags'))
        const [one, two] = Array.from(document.querySelectorAll('.taginput .tags'), (tags) =>
            tags.getBoundingClientRect(),
        )
        expect(parseFloat(style[`margin${start}`])).toBeGreaterThan(0)
        expect(parseFloat(style[`margin${end}`])).toBeGreaterThan(
            parseFloat(style[`margin${start}`]),
        )
        expect(indent(one, two) - one.width).toBeGreaterThan(8)
    })

    it.each(['left', 'right'])(
        'draws the line of vertical steps, label on the %s',
        async (label) => {
            mount(steps, { vertical: true, label })
            await nextTick()
            const step = box('.step-items .step-item:nth-child(2)')
            const marker = box('.step-items .step-item:nth-child(2) .step-marker')
            const line = getComputedStyle(find('.step-items .step-item:nth-child(2)'), '::before')
            const middle = step.left + parseFloat(line.left) + parseFloat(line.width) / 2
            expect(middle).toBeCloseTo(marker.left + marker.width / 2, 0)
        },
    )

    it.each(['', 'ltr', 'rtl'])('slides the next tab in from the end, with dir="%s"', (own) => {
        // the classes of the first frame, which is too short to catch
        mount(
            `<div class="tab-content">
                <div class="tab-item slide-prev-enter-from" :dir="state.own || undefined">Next</div>
                <div class="tab-item slide-next-enter-from" :dir="state.own || undefined">Previous</div>
            </div>`,
            { own },
        )
        const x = (selector: string) => new DOMMatrix(getComputedStyle(find(selector)).transform).e
        const sign = dir === 'ltr' ? 1 : -1
        expect(x('.slide-prev-enter-from') * sign).toBeGreaterThan(0)
        expect(x('.slide-next-enter-from') * sign).toBeLessThan(0)
    })

    it.each(['', 'ltr', 'rtl'])(
        'slides the next item of a carousel in from the end, with dir="%s"',
        (own) => {
            mount(
                `<div class="carousel-items">
                    <div class="carousel-item slide-prev-enter-from" :dir="state.own || undefined">Next</div>
                </div>`,
                { own },
            )
            const { transform } = getComputedStyle(find('.carousel-item'))
            const sign = dir === 'ltr' ? 1 : -1
            expect(new DOMMatrix(transform).e * sign).toBeGreaterThan(0)
        },
    )

    it('lets an app style what has a rule for right-to-left', async () => {
        // the same weight as the left-to-right rules, or less
        mount(
            `<component is="style">
                .dropdown + .dropdown { margin-left: 3px; margin-right: 3px }
                .tags.inline-tags:not(:last-child) { margin-left: 3px; margin-right: 3px }
                .slide-prev-enter-from { transform: none }
                .step-item::before { transform: none }
                .b-table .table th .th-wrap.is-numeric { flex-direction: column }
            </component>
            <div><b-dropdown /><b-dropdown /></div>
            <div><b-tag attached closable>One</b-tag><b-tag attached closable>Two</b-tag></div>
            <div><div class="tab-item slide-prev-enter-from">Next</div></div>
            <b-steps :has-navigation="false"><b-step-item label="One" /><b-step-item label="Two" /></b-steps>
            ${table}`,
            { rows },
        )
        await nextTick()
        const dropdown = getComputedStyle(find('.dropdown + .dropdown'))
        expect([dropdown.marginLeft, dropdown.marginRight]).toEqual(['3px', '3px'])
        const tags = getComputedStyle(find('.inline-tags'))
        expect([tags.marginLeft, tags.marginRight]).toEqual(['3px', '3px'])
        expect(getComputedStyle(find('.slide-prev-enter-from')).transform).toBe('none')
        const step = find('.step-items .step-item:nth-child(2)')
        expect(getComputedStyle(step, '::before').transform).toBe('none')
        expect(getComputedStyle(find('.th-wrap.is-numeric')).flexDirection).toBe('column')
    })
})

it.each(['ltr', 'rtl', 'auto'])('keeps room for the arrow of a select with dir="%s"', (dir) => {
    // `dir` goes to the native select, the arrow stays on the right
    mount(`<b-select :dir="state.dir"><option>One</option></b-select>`, { dir })
    expect(parseFloat(getComputedStyle(find('select')).paddingRight)).toBeCloseTo(40)
})
