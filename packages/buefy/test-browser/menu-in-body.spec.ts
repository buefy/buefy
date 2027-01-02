import { userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import './short-animations.css'
import { anyPart, part } from '../test-adapters/parts'

/*
 * A menu with `append-to-body` lies next to its trigger, in both directions. The side on which it
 * opens doesn't follow the direction, so it has the same place in both.
 */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))

/** Sets styles of the page for one test. */
const setPage = (dir: string, body: Partial<CSSStyleDeclaration>) => {
    document.documentElement.dir = dir
    Object.assign(document.body.style, body)
    onTestFinished(() => {
        document.documentElement.removeAttribute('dir')
        document.body.removeAttribute('style')
        window.scrollTo(0, 0)
    })
}

const dropdown = (attributes: string) =>
    `<b-dropdown append-to-body ${attributes}>
        <template #trigger><button class="trigger">A long name for it</button></template>
        <b-dropdown-item>Item</b-dropdown-item></b-dropdown>`
const items = `:data="['a', 'b']" open-on-focus`

type Edge = 'left' | 'right'
/** What it is, the template, and which edges of the menu and the trigger line up. */
const menus: [name: string, template: string, edge: Edge][] = [
    ['dropdown', dropdown(''), 'left'],
    ['dropdown on the left', dropdown('position="is-bottom-left"'), 'right'],
    ['dropdown above', dropdown('position="is-top-right"'), 'left'],
    ['dropdown with an automatic side', dropdown('position="is-auto-left"'), 'right'],
    ['expanded dropdown', dropdown('expanded'), 'left'],
    [
        'dropdown with the classes of its parent',
        `<div class="has-text-centered p-5">${dropdown('append-to-body-copy-parent')}</div>`,
        'left',
    ],
    ['datepicker', '<b-datepicker append-to-body />', 'left'],
    ['timepicker', '<b-timepicker append-to-body />', 'left'],
    ['clockpicker', '<b-clockpicker append-to-body />', 'left'],
    ['datetimepicker', '<b-datetimepicker append-to-body />', 'left'],
    ['colorpicker', '<b-colorpicker append-to-body />', 'left'],
    ['autocomplete', `<b-autocomplete append-to-body ${items} />`, 'left'],
    ['taginput', `<b-taginput append-to-body autocomplete ${items} />`, 'left'],
]

const pages: [name: string, body: Partial<CSSStyleDeclaration>][] = [
    ['page', {}],
    ['page with a margin', { margin: '30px' }],
    ['page with position: relative', { position: 'relative' }],
]

describe.each(['ltr', 'rtl'])('in a page with dir="%s"', (dir) => {
    describe.each(menus)('a %s', (_name, template, edge) => {
        it.each([...pages.map((page) => [...page, ''] as const), ['modal', {}, 'modal'] as const])(
            'is at its trigger in a %s',
            async (_page, body, around) => {
                setPage(dir, body)
                const content = `<div style="padding: 1200px 300px 1500px; width: 1000px">${template}</div>`
                mount(around ? `<b-modal :model-value="true">${content}</b-modal>` : content)
                const trigger = $(`.trigger, input, ${part('colorpicker')} button`)
                trigger.scrollIntoView({ block: 'center' })
                await settle()
                await userEvent.click(trigger)
                await expect
                    .poll(() =>
                        $(
                            `body > div:last-child ${anyPart('dropdown.content', 'autocomplete.content')}`,
                        ).checkVisibility(),
                    )
                    .toBe(true)
                await settle()
                const menu = $(
                    `body > div:last-child ${anyPart('dropdown.menu', 'autocomplete.menu')}`,
                ).getBoundingClientRect()
                const { left, right, top, bottom } = (
                    trigger.closest(
                        `${part('dropdown.trigger')}, ${part('taginput')}, ${part('input.control')}`,
                    ) ?? trigger
                ).getBoundingClientRect()
                const expected = { left, right }[edge]
                expect(Math.abs(menu[edge] - expected)).toBeLessThan(2)
                // below or above it
                expect(
                    Math.min(Math.abs(menu.top - bottom), Math.abs(menu.bottom - top)),
                ).toBeLessThan(6)
                expect(menu.width).toBeGreaterThan(50)
            },
        )
    })

    it.each(['is-top', 'is-bottom', 'is-left', 'is-right'])(
        'a tooltip is at its trigger with %s',
        async (position) => {
            setPage(dir, {})
            mount(
                `<div style="padding: 1200px 300px 1500px; width: 1000px">
                    <b-tooltip append-to-body label="Text" position="${position}">
                        <button class="trigger">Trigger</button></b-tooltip></div>`,
            )
            $('.trigger').scrollIntoView({ block: 'center' })
            await settle()
            await userEvent.hover($('.trigger'))
            await expect.poll(() => $(part('tooltip.content')).checkVisibility()).toBe(true)
            await settle()
            const tooltip = $(part('tooltip.content')).getBoundingClientRect()
            const trigger = $('.trigger').getBoundingClientRect()
            const gap = {
                'is-top': trigger.top - tooltip.bottom,
                'is-bottom': tooltip.top - trigger.bottom,
                'is-left': trigger.left - tooltip.right,
                'is-right': tooltip.left - trigger.right,
            }[position]!
            expect(gap).toBeGreaterThan(-1)
            expect(gap).toBeLessThan(20)
            const middle = ({ left, right, top, bottom }: DOMRect) =>
                position === 'is-top' || position === 'is-bottom' ? left + right : top + bottom
            expect(Math.abs(middle(tooltip) - middle(trigger))).toBeLessThan(6)
        },
    )
})
