import { describe, expect, it } from 'vitest'

import { mount } from './mount'
import './no-animations.css'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!

/** The one of two joined parts that is painted where they overlap. */
const onTop = (first: string, second: string) => {
    const [a, b] = [find(first), find(second)].map((element) => element.getBoundingClientRect())
    const left = Math.max(a.left, b.left)
    const right = Math.min(a.right, b.right)
    expect(right - left).toBeGreaterThan(0.9)
    const top = document.elementFromPoint((left + right) / 2, a.top + a.height / 2)!
    return [first, second].find((selector) => find(selector).contains(top))
}

const button = (attributes = '') =>
    `<p class="control"><b-button class="next" ${attributes}>Go</b-button></p>`
const fields = {
    input: ['<b-input expanded />', '.input'],
    select: ['<b-select><option>A</option></b-select>', 'select'],
    autocomplete: ['<b-autocomplete expanded />', '.input'],
    taginput: ['<b-taginput expanded />', '.taginput-container'],
    datepicker: ['<b-datepicker expanded />', '.input'],
}

describe.each(['ltr', 'rtl'])('joined parts in %s', (dir) => {
    describe.each(Object.entries(fields))('with a %s', (_, [field, selector]) => {
        const mountJoined = (before: string, after: string) =>
            mount(`<div dir="${dir}" style="width: 30em"><b-field>${before}${field}${after}
                </b-field></div>`)

        it.each(['', 'type="is-light"', 'disabled'])(
            'show the edge of the field next to a button %s',
            (attributes) => {
                mountJoined('', button(attributes))
                expect(onTop(selector, '.next')).toBe(selector)
            },
        )

        it('show the edge of the field on both sides', () => {
            mountJoined(
                `<p class="control"><span class="button is-static before">A</span></p>`,
                `<p class="control"><span class="button next">B</span></p>`,
            )
            expect(onTop('.before', selector)).toBe(selector)
            expect(onTop(selector, '.next')).toBe(selector)
        })

        it.each(['is-primary', 'is-danger', 'is-dark'])('do not cover a button that %s', (type) => {
            mountJoined('', button(`type="${type}"`))
            expect(onTop(selector, '.next')).toBe('.next')
        })

        it.each(['is-hovered', 'is-focused', 'is-active'])(
            'show the whole edge of a button that %s',
            (state) => {
                mountJoined('', button())
                find('.next').classList.add(state)
                expect(onTop(selector, '.next')).toBe('.next')
            },
        )

        it('show the whole ring of a focused button', () => {
            mountJoined('', button())
            find('.next').focus({ focusVisible: true } as FocusOptions)
            expect(onTop(selector, '.next')).toBe('.next')
        })
    })

    it.each(['is-hovered', 'is-focused', 'is-active'])(
        'show the whole edge of a colored button between fields that %s',
        (state) => {
            mount(`<div dir="${dir}" style="width: 30em"><b-field><b-input expanded />
                ${button('type="is-primary"')}<b-select class="last"><option>A</option></b-select>
                </b-field></div>`)
            find('.next').classList.add(state)
            expect(onTop('.input', '.next')).toBe('.next')
            expect(onTop('.next', '.last select')).toBe('.next')
        },
    )

    // its parts touch, but don't overlap
    it('show the edge of a number input', () => {
        mount(`<div dir="${dir}"><b-numberinput controls-position="compact" /></div>`)
        const [before, input, after] = [...document.querySelectorAll('.b-numberinput > .control')]
            .map((element) => element.getBoundingClientRect())
            .sort((a, b) => a.left - b.left)
        expect(input.left).toBeCloseTo(before.right, 1)
        expect(after.left).toBeCloseTo(input.right, 1)
    })

    it('do not cover a disabled button with a disabled field', () => {
        mount(`<div dir="${dir}"><b-field><b-input disabled />${button()}</b-field></div>`)
        expect(onTop('.input', '.next')).toBe('.next')
    })
})

it('keeps an open menu above joined parts', async () => {
    mount(
        `<div style="padding-top: 20em; width: 30em"><b-field>
            <b-dropdown position="is-top-right"><template #trigger><b-button>Menu</b-button></template>
                <b-dropdown-item>One</b-dropdown-item></b-dropdown>
            <b-input expanded />${button('type="is-primary"')}</b-field>
        <div style="height: 4em"></div>
        <b-field><b-taginput expanded :data="['One', 'Two']" open-on-focus />${button()}</b-field>
        <b-field class="below"><b-input />${button('type="is-primary"')}</b-field></div>`,
    )
    find('.dropdown-trigger .button').click()
    await expect.poll(() => find('.dropdown-item').offsetHeight).toBeGreaterThan(0)
    const isOnTop = (element: Element) => {
        const { left, top, width, height } = element.getBoundingClientRect()
        return element.contains(document.elementFromPoint(left + width / 2, top + height / 2))
    }
    expect(isOnTop(find('.dropdown-item'))).toBe(true)

    find('.taginput input').focus()
    const last = () => find('.taginput .dropdown-item:nth-of-type(2)')
    await expect.poll(() => last()?.offsetHeight).toBeGreaterThan(0)
    await expect.poll(() => isOnTop(last())).toBe(true)
})
