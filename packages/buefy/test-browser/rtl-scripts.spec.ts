import { userEvent } from 'vitest/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { mount } from './mount'
import { anyPart, part } from '../test-adapters/parts'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const box = (selector: string) => find(selector).getBoundingClientRect()

// What a script moves or measures. `rtl.spec.ts` has what only the styles decide.
describe.each(['ltr', 'rtl'] as const)('in a %s page', (dir) => {
    beforeEach(() => {
        document.documentElement.dir = dir
    })
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    /** How far a box is from the start edge of another one, in reading direction. */
    const indent = (outer: DOMRect, inner: DOMRect) =>
        dir === 'ltr' ? inner.left - outer.left : outer.right - inner.right

    /** `amount` in reading direction, as a distance to the right. */
    const toRight = (amount: number) => (dir === 'ltr' ? amount : -amount)

    /** Presses, moves and releases the mouse. `dx` is to the right. */
    const drag = async (selector: string, ...moves: number[]) => {
        const { left, top, width, height } = box(selector)
        const at = { clientX: left + width / 2, clientY: top + height / 2 }
        const target = find(selector)
        const send = (type: string, dx: number) =>
            target.dispatchEvent(
                new MouseEvent(type, {
                    ...at,
                    clientX: at.clientX + dx,
                    bubbles: true,
                    cancelable: true,
                }),
            )
        send('mousedown', 0)
        for (const dx of moves) {
            send('mousemove', dx)
            await nextTick()
        }
        send('mouseup', moves[moves.length - 1])
        await nextTick()
    }

    /** Where an icon points: the side in its name, or the other one if it is turned around. */
    const side = (selector: string) => {
        const icon = find(`${selector} > *`)
        const { a } = new DOMMatrix(getComputedStyle(icon).transform)
        const named = icon.getAttribute('class')!.includes('left') ? 'left' : 'right'
        if (a > 0) return named
        return named === 'left' ? 'right' : 'left'
    }
    const [toStart, toEnd] = dir === 'ltr' ? ['left', 'right'] : ['right', 'left']

    describe('Table', () => {
        const rows = [{ id: 1, name: 'Anna', city: 'Utrecht', date: 'May' }]
        // `own` is for a cell with numbers or names in another direction than the page
        const table = `<div style="width: 300px">
            <b-table :data="state.rows" checkable sticky-checkbox :mobile-cards="false">
                <b-table-column field="id" label="ID" width="50" sticky
                    :th-attrs="() => ({ dir: state.own, class: 'id' })"
                    :td-attrs="() => ({ dir: state.own, class: 'id' })"
                    v-slot="{ row }">{{ row.id }}</b-table-column>
                <b-table-column field="name" label="Name" v-slot="{ row }">
                    <div style="width: 600px">{{ row.name }}</div>
                </b-table-column>
                <b-table-column field="date" label="Date" width="60" sticky
                    :th-attrs="() => ({ class: 'date' })" :td-attrs="() => ({ class: 'date' })"
                    v-slot="{ row }">{{ row.date }}</b-table-column>
                <b-table-column field="city" label="City" v-slot="{ row }">
                    <div style="width: 600px">{{ row.city }}</div>
                </b-table-column>
            </b-table>
        </div>`

        it.each([undefined, 'ltr', 'rtl', 'auto'])(
            'keeps sticky columns at the start while scrolling, with dir="%s" on a cell',
            async (own) => {
                mount(table, { rows, own })
                const wrapper = find(part('table.wrapper'))
                wrapper.scrollLeft = toRight(800)
                expect(wrapper.scrollLeft).toBe(toRight(800))
                for (const section of ['thead', 'tbody']) {
                    const at = (cell: string) =>
                        indent(box(part('table.wrapper')), box(`${section} ${cell}`))
                    expect(at(part('table.checkbox-cell'))).toBeCloseTo(0, 0)
                    const width = () => box(`${section} ${part('table.checkbox-cell')}`).width
                    // once the browser has told the table how wide the checkboxes are
                    await expect.poll(() => at('.id') - width()).toBeCloseTo(0, 0)
                    expect(at('.date')).toBeCloseTo(width() + 50, 0)
                }
            },
        )

        it('keeps a sticky checkbox at the start in a table in a sticky cell', () => {
            mount(
                `<b-table :data="state.rows" checkable sticky-checkbox :mobile-cards="false">
                    <b-table-column label="ID" width="50" sticky>
                        <div class="inner" style="width: 200px">
                            <b-table :data="state.rows" checkable sticky-checkbox scrollable :mobile-cards="false">
                                <b-table-column label="Name">
                                    <div style="width: 600px">Anna</div>
                                </b-table-column>
                            </b-table>
                        </div>
                    </b-table-column>
                </b-table>`,
                { rows },
            )
            const wrapper = find(`.inner ${part('table.wrapper')}`)
            wrapper.scrollLeft = toRight(300)
            expect(wrapper.scrollLeft).toBe(toRight(300))
            const cell = box(`.inner td${part('table.checkbox-cell')}`)
            expect(indent(box(`.inner ${part('table.wrapper')}`), cell)).toBeCloseTo(0, 0)
        })
    })

    describe('Slider', () => {
        /** How far the middle of an element is from the start of the track, from 0 to 100. */
        const place = (element: Element) => {
            const rect = element.getBoundingClientRect()
            const track = box('.b-slider-track')
            const middle = new DOMRect(rect.left + rect.width / 2, 0, 0, 0)
            return (indent(track, middle) / track.width) * 100
        }
        const all = (selector: string) => Array.from(document.querySelectorAll(selector))

        it('puts the bar, the thumbs and the ticks at their values', () => {
            mount(
                `<div style="width: 400px; margin: 50px">
                    <b-slider :model-value="[20, 60]" :step="20" ticks />
                </div>`,
            )
            const track = box('.b-slider-track')
            const bar = box('.b-slider-fill')
            expect(indent(track, bar)).toBeCloseTo(80, 0)
            expect(bar.width).toBeCloseTo(160, 0)
            const [first, second] = all('.b-slider-thumb-wrapper').map(place)
            expect(first).toBeCloseTo(20, 0)
            expect(second).toBeCloseTo(60, 0)
            all('.b-slider-tick').forEach((tick, index) => {
                expect(place(tick)).toBeCloseTo(20 * (index + 1), 0)
            })
            expect(all('.b-slider-tick')).toHaveLength(4)
        })

        it.each(['ltr', 'rtl', 'auto'])('puts a tick with dir="%s" at its value', (own) => {
            mount(
                `<div style="width: 400px; margin: 50px">
                    <b-slider><b-slider-tick :value="20" :dir="state.own">Low</b-slider-tick></b-slider>
                </div>`,
                { own },
            )
            expect(place(find('.b-slider-tick'))).toBeCloseTo(20, 0)
            expect(place(find('.b-slider-tick-label'))).toBeCloseTo(20, 0)
        })

        it('takes the value under the pointer', async () => {
            const state = mount(
                `<div style="width: 400px; margin: 50px"><b-slider v-model="state.value" /></div>`,
                { value: 50 },
            )
            const x = dir === 'ltr' ? 80 : 320
            await userEvent.click(find('.b-slider-track'), { position: { x, y: 2 } })
            expect(state.value).toBe(20)
            expect(place(find('.b-slider-thumb-wrapper'))).toBeCloseTo(20, 0)
        })

        it('moves the thumb with the pointer', async () => {
            const state = mount(
                `<div style="width: 400px; margin: 50px"><b-slider v-model="state.value" /></div>`,
                { value: 50 },
            )
            await drag('.b-slider-thumb', 10, 40)
            expect(state.value).toBe(50 + toRight(10))
            await drag('.b-slider-thumb', -80)
            expect(state.value).toBe(50 - toRight(10))
        })

        it('moves the thumb in the direction of the arrow key', async () => {
            const state = mount(
                `<div style="width: 400px; margin: 50px"><b-slider v-model="state.value" /></div>`,
                { value: 50 },
            )
            const thumb = find('.b-slider-thumb')
            thumb.focus()
            const press = async (key: string) => {
                const before = state.value
                await userEvent.keyboard(`{${key}}`)
                return state.value - before
            }
            expect(await press('ArrowRight')).toBe(toRight(1))
            expect(await press('ArrowLeft')).toBe(toRight(-1))
            expect(await press('ArrowUp')).toBe(1)
            expect(await press('ArrowDown')).toBe(-1)
            await press('Home')
            expect(state.value).toBe(0)
            await press('End')
            expect(state.value).toBe(100)
        })

        it('follows the `dir` of an element around it, also when that changes', async () => {
            const state = mount(
                `<div :dir="state.own" style="width: 400px; margin: 50px">
                    <b-slider v-model="state.value" />
                </div>`,
                { value: 20, own: dir === 'ltr' ? 'rtl' : 'ltr' },
            )
            const thumb = find('.b-slider-thumb')
            thumb.focus()
            expect(place(thumb)).toBeCloseTo(80, 0)
            await userEvent.keyboard('{ArrowRight}')
            expect(state.value).toBe(20 - toRight(1))
            state.own = dir
            await nextTick()
            expect(place(thumb)).toBeCloseTo(state.value, 0)
            await userEvent.keyboard('{ArrowRight}')
            expect(state.value).toBe(20)
        })
    })

    describe('Carousel', () => {
        const carousel = `<div style="width: 400px">
            <b-carousel v-model="state.value" :autoplay="false" :arrow-hover="false">
                <b-carousel-item v-for="i in 3" :key="i">
                    <div style="height: 200px">Item {{ i }}</div>
                </b-carousel-item>
            </b-carousel>
        </div>`

        it('has the next arrow and the last indicator at the end', async () => {
            mount(carousel, { value: 1 })
            await nextTick()
            const outer = box(part('carousel'))
            expect(indent(outer, box(part('carousel.arrow', 'direction:previous')))).toBeCloseTo(
                24,
                0,
            )
            const next = box(part('carousel.arrow', 'direction:next'))
            expect(indent(outer, next) + next.width).toBeCloseTo(400 - 24, 0)
            const first = box(`${part('carousel.indicator')}:first-child`)
            const last = box(`${part('carousel.indicator')}:last-child`)
            expect(indent(first, last)).toBeGreaterThan(0)
            expect(side(part('carousel.arrow', 'direction:previous'))).toBe(toStart)
            expect(side(part('carousel.arrow', 'direction:next'))).toBe(toEnd)
        })

        it('goes to the item that is dragged in', async () => {
            const state = mount(carousel, { value: 1 })
            await nextTick()
            // only elements with `draggable` start a drag
            find(`${part('carousel.item')}:nth-child(2) > div`).draggable = true
            await drag(`${part('carousel.item')}:nth-child(2) > div`, -100)
            expect(state.value).toBe(1 + toRight(1))
            state.value = 1
            await nextTick()
            await drag(`${part('carousel.item')}:nth-child(2) > div`, 100)
            expect(state.value).toBe(1 - toRight(1))
        })
    })

    describe('CarouselList', () => {
        const list = `<div style="width: 400px">
            <b-carousel-list v-model="state.value" :data="state.data" :items-to-show="2"
                :arrow-hover="false">
                <template #item="{ list }"><div style="height: 100px">{{ list.name }}</div></template>
            </b-carousel-list>
        </div>`
        const data = ['A', 'B', 'C', 'D', 'E'].map((name) => ({ name }))
        const slide = (index: number) =>
            indent(
                box(part('carousel-list')),
                box(`${part('carousel-list.slide')}:nth-child(${index + 1})`),
            )

        it('shows the chosen item at the start', async () => {
            const state = mount(list, { value: 0, data })
            await expect.poll(() => slide(0)).toBeCloseTo(0, 0)
            expect(slide(1)).toBeCloseTo(200, 0)
            state.value = 2
            await expect.poll(() => slide(2)).toBeCloseTo(0, 0)
            await userEvent.click(find(part('carousel-list.arrow', 'direction:next')))
            expect(state.value).toBe(3)
            await expect.poll(() => slide(3)).toBeCloseTo(0, 0)
        })

        it('has arrows that point outwards, and the previous one at the start', async () => {
            // not the last item, which hides the next arrow
            mount(list, { value: 2, data })
            await expect.poll(() => slide(2)).toBeCloseTo(0, 0)
            expect(side(part('carousel-list.arrow', 'direction:previous'))).toBe(toStart)
            expect(side(part('carousel-list.arrow', 'direction:next'))).toBe(toEnd)
            const outer = box(part('carousel-list'))
            expect(
                indent(outer, box(part('carousel-list.arrow', 'direction:previous'))),
            ).toBeCloseTo(24, 0)
        })

        it('moves the items with the pointer', async () => {
            const state = mount(list, { value: 2, data })
            await expect.poll(() => slide(2)).toBeCloseTo(0, 0)
            const item = find(`${part('carousel-list.slide')}:nth-child(3)`)
            const { left, top } = item.getBoundingClientRect()
            const at = { clientX: left + 100, clientY: top + 50, bubbles: true, cancelable: true }
            item.dispatchEvent(new MouseEvent('mousedown', at))
            window.dispatchEvent(new MouseEvent('mousemove', { ...at, clientX: at.clientX - 150 }))
            // no transition while dragging
            await expect.poll(() => item.getBoundingClientRect().left).toBeCloseTo(left - 150, 0)
            window.dispatchEvent(new MouseEvent('mouseup', { ...at, clientX: at.clientX - 150 }))
            expect(state.value).toBe(2 + toRight(1))
        })

        it('follows a `dir` that changes', async () => {
            const state = mount(`<div :dir="state.own">${list}</div>`, { value: 2, data, own: dir })
            await expect.poll(() => slide(2)).toBeCloseTo(0, 0)
            state.own = dir === 'ltr' ? 'rtl' : 'ltr'
            // the start edge of the other direction
            await expect.poll(() => slide(2)).toBeCloseTo(200, 0)
        })
    })

    describe('Icons', () => {
        const names = { prev: 'chevron-left', next: 'chevron-right' }
        const swapped = { prev: 'chevron-right', next: 'chevron-left' }
        const icons = ':icon-prev="state.prev" :icon-next="state.next"'
        type IconButton =
            'pagination.button' | 'datepicker.navigation-button' | 'steps.navigation-button'
        /** The icon in the button to one side. */
        const iconIn = (button: IconButton) => {
            const box = anyPart(
                'pagination.icon',
                'datepicker.navigation-icon',
                'steps.navigation-icon',
            )
            return (to: 'previous' | 'next') => `${part(button, `direction:${to}`)} ${box}`
        }
        const components = [
            [
                'Pagination',
                iconIn('pagination.button'),
                `<b-pagination :total="50" :model-value="2" ${icons} />`,
            ],
            [
                'Datepicker',
                iconIn('datepicker.navigation-button'),
                `<b-datepicker inline :focused-date="state.date" ${icons} />`,
            ],
            [
                'Steps',
                iconIn('steps.navigation-button'),
                `<b-steps :model-value="1" ${icons}><b-step-item v-for="i in 3" :key="i" /></b-steps>`,
            ],
        ] as const

        it.each(components)(
            'points outwards on the buttons of %s',
            async (_name, iconTo, template) => {
                mount(template, {
                    ...names,
                    date: new Date(2026, 5, 15),
                })
                await nextTick()
                expect(indent(box(iconTo('previous')), box(iconTo('next')))).toBeGreaterThan(0)
                expect(side(iconTo('previous'))).toBe(toStart)
                expect(side(iconTo('next'))).toBe(toEnd)
            },
        )

        it.each(components)(
            'keeps the icons that an app swapped, on %s',
            async (_name, iconTo, template) => {
                mount(template, {
                    ...swapped,
                    date: new Date(2026, 5, 15),
                })
                await nextTick()
                expect(side(iconTo('previous'))).toBe('right')
                expect(side(iconTo('next'))).toBe('left')
            },
        )

        it('lets an app turn an icon itself', () => {
            const icon = `${part('pagination.button', 'direction:previous')} i`
            mount(
                `<component is="style">${icon} { transform: rotate(180deg) }</component>
                <b-pagination :total="50" :model-value="2" />`,
            )
            const { a, d } = new DOMMatrix(getComputedStyle(find(icon)).transform)
            expect([a, d].map(Math.round)).toEqual([-1, -1])
        })

        it.each(['chevron-right', 'chevron-left', 'play'])(
            'points down when the details of a row are open, with %s',
            async (icon) => {
                mount(
                    `<b-table :data="state.rows" detailed detail-key="id" :detail-icon="state.icon">
                        <b-table-column field="id" label="ID" v-slot="{ row }">{{ row.id }}</b-table-column>
                        <template #detail>Details</template>
                    </b-table>`,
                    { rows: [{ id: 1 }], icon },
                )
                const cell = part('table.toggle-icon')
                const expected = { 'chevron-right': toEnd, 'chevron-left': 'left' }[icon] ?? 'right'
                expect(side(cell)).toBe(expected)
                await userEvent.click(find(`${part('table.toggle-cell')} a`))
                // the icon points to one side, and its box turns that down
                const turn = () => new DOMMatrix(getComputedStyle(find(cell)).transform).b
                // an unswapped page with an icon to the left always turned it up
                const down = dir === 'ltr' || icon === 'play' ? 1 : -1
                await expect.poll(turn).toBeCloseTo(down)
                expect(side(cell)).toBe(expected)
            },
        )

        it('points to the next item of a breadcrumb, unless an app decides', () => {
            mount(
                `<component is="style">.own.breadcrumb li + li::before { content: ">" }</component>
                <b-breadcrumb v-for="own in ['', 'own']" :class="own" separator="has-arrow-separator">
                    <b-breadcrumb-item>One</b-breadcrumb-item><b-breadcrumb-item>Two</b-breadcrumb-item>
                </b-breadcrumb>`,
            )
            const separator = (list: string) =>
                getComputedStyle(find(`${list} li:nth-child(2)`), '::before').content
            expect(separator('.breadcrumb:not(.own)')).toBe(dir === 'ltr' ? '"\u2192"' : '"\u2190"')
            expect(separator('.own')).toBe('">"')
        })
    })

    describe('Tree', () => {
        it('points to the children of a closed node', () => {
            mount(`<b-tree :data="state.nodes" />`, {
                nodes: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }],
            })
            expect(side(`${part('tree.toggle')} > *`)).toBe(toEnd)
        })

        it('opens and closes a node with the arrow key that points there', async () => {
            mount(`<b-tree :data="state.nodes" />`, {
                nodes: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }],
            })
            const node = find('.b-tree-node')
            const [open, close] = dir === 'ltr' ? ['Right', 'Left'] : ['Left', 'Right']
            node.focus()
            await userEvent.keyboard(`{Arrow${close}}`)
            expect(node.getAttribute('aria-expanded')).toBe('false')
            await userEvent.keyboard(`{Arrow${open}}`)
            expect(node.getAttribute('aria-expanded')).toBe('true')
            await userEvent.keyboard(`{Arrow${open}}`)
            expect(document.activeElement!.textContent).toContain('Child')
            await userEvent.keyboard(`{Arrow${close}}`)
            expect(document.activeElement).toBe(node)
            await userEvent.keyboard(`{Arrow${close}}`)
            expect(node.getAttribute('aria-expanded')).toBe('false')
        })
    })

    describe('Arrow keys', () => {
        const middle = (element: Element) => {
            const { left, top, width, height } = element.getBoundingClientRect()
            return { x: left + width / 2, y: top + height / 2 }
        }
        /** Presses a key, and tells how far that moves what has the focus on the screen. */
        const press = async (key: string) => {
            const before = middle(document.activeElement!)
            await userEvent.keyboard(`{${key}}`)
            await nextTick()
            const after = middle(document.activeElement!)
            return { x: Math.round(after.x - before.x), y: Math.round(after.y - before.y) }
        }

        const tabs = `<b-tabs :vertical="state.vertical">
            <b-tab-item v-for="name in ['One', 'Two', 'Three']" :key="name" :label="name" />
        </b-tabs>`

        it('moves to the tab on that side', async () => {
            mount(tabs, { vertical: false })
            await nextTick()
            const [first, second, third] = Array.from(
                document.querySelectorAll<HTMLElement>('[role="tab"]'),
            )
            second.focus()
            expect((await press('ArrowRight')).x).toBeGreaterThan(0)
            expect(document.activeElement).toBe(dir === 'ltr' ? third : first)
            expect((await press('ArrowLeft')).x).toBeLessThan(0)
            expect(document.activeElement).toBe(second)
            // and from the last one on a side to the one on the other side
            await press('ArrowRight')
            await press('ArrowRight')
            expect(document.activeElement).toBe(dir === 'ltr' ? first : third)
        })

        it('keeps the keys of vertical tabs', async () => {
            mount(tabs, { vertical: true })
            await nextTick()
            const second = document.querySelectorAll<HTMLElement>('[role="tab"]')[1]
            second.focus()
            expect((await press('ArrowDown')).y).toBeGreaterThan(0)
            expect((await press('ArrowUp')).y).toBeLessThan(0)
            expect(await press('ArrowRight')).toEqual({ x: 0, y: 0 })
            expect(await press('ArrowLeft')).toEqual({ x: 0, y: 0 })
            expect(document.activeElement).toBe(second)
        })

        it.each([
            // in the middle of a row of the calendar
            ['day', undefined, new Date(2026, 5, 17)],
            ['month', 'month', new Date(2026, 4, 1)],
        ] as const)('moves to the %s on that side', async (name, type, date) => {
            mount(`<b-datepicker inline :type="state.type" :model-value="state.date" />`, {
                type,
                date,
            })
            await nextTick()
            find(part(`datepicker.${name}`, 'selected')).focus()
            const right = await press('ArrowRight')
            expect(right.x).toBeGreaterThan(0)
            expect(right.y).toBe(0)
            const left = await press('ArrowLeft')
            expect(left).toEqual({ x: -right.x, y: 0 })
            expect((await press('ArrowDown')).y).toBeGreaterThan(0)
            expect((await press('ArrowUp')).y).toBeLessThan(0)
        })

        it('chooses more or fewer stars, towards that side', async () => {
            const state = mount(`<b-rate v-model="state.value" />`, { value: 3 })
            const target = find(`${part('rate')} [tabindex="0"], ${part('rate')}[tabindex="0"]`)
            target.focus()
            await userEvent.keyboard('{ArrowRight}')
            expect(state.value).toBe(3 + toRight(1))
            await userEvent.keyboard('{ArrowLeft}')
            expect(state.value).toBe(3)
        })

        // The colors are at the same place in both directions, and so are the keys
        it.each(['alpha-thumb', 'shade-thumb'] as const)(
            'moves the %s of a colorpicker to that side',
            async (name) => {
                const thumb = part(`colorpicker.${name}`)
                mount(
                    `<b-colorpicker inline alpha representation="square" model-value="#33669980" />`,
                )
                await nextTick()
                find(thumb).focus()
                const move = async (key: string) => {
                    const before = middle(find(thumb)).x
                    // one step can be less than a pixel
                    await userEvent.keyboard(`{${key}}{${key}}{${key}}`)
                    await nextTick()
                    return middle(find(thumb)).x - before
                }
                expect(await move('ArrowRight')).toBeGreaterThan(0)
                expect(await move('ArrowLeft')).toBeLessThan(0)
            },
        )
    })
})
