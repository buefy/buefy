import axe from 'axe-core'
import { page, userEvent } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { mount } from './mount'
import { anyPart, part } from '../test-adapters/parts'

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const wrapper = () => find(part('table.wrapper'))
const settle = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms))
const rect = (selector: string) => find(selector).getBoundingClientRect()

afterEach(async () => {
    document.documentElement.dir = ''
    await page.viewport(1200, 800)
})

const names = ['identifier', 'description', 'department', 'responsible', 'modification']
const row = () => Object.fromEntries(names.map((name) => [name, `Unbreakable_${name}`]))

const mountTable = async (attributes: string, { sortable = false, count = 12 } = {}) => {
    const state = mount(
        `<button id="before">Before</button>
        <div id="box" :style="{ width, maxWidth: '100%' }">
            <b-table ${attributes} :data="rows" :columns="columns" />
        </div>`,
        {
            width: '600px',
            rows: Array.from({ length: count }, row),
            columns: names.map((name) => ({ field: name, label: name, sortable })),
        },
    )
    await settle()
    return state
}

describe.each(['ltr', 'rtl'])('a scrollable table, %s', (dir) => {
    const setup = async (width: number) => {
        document.documentElement.dir = dir
        await page.viewport(width, 800)
    }

    describe.each([320, 1024, 1366])('at %ipx', (width) => {
        it.each([
            '',
            'sticky-header',
            'paginated per-page="5"',
            'detailed',
            'checkable',
            'focusable',
            'draggable draggable-column',
        ])('scrolls to its end with "%s"', async (attributes) => {
            await setup(width)
            await mountTable(`scrollable :mobile-cards="false" ${attributes}`)
            expect(rect(part('table.wrapper')).width).toBeLessThanOrEqual(rect('#box').width)
            expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
            wrapper().scrollLeft = dir === 'rtl' ? -9999 : 9999
            const last = rect('tbody td:last-child')
            expect(last.left).toBeGreaterThanOrEqual(rect(part('table.wrapper')).left - 1)
            expect(last.right).toBeLessThanOrEqual(rect(part('table.wrapper')).right + 1)
        })

        it('does not scroll sideways as cards', async () => {
            await setup(width)
            await mountTable('scrollable card-layout')
            expect(wrapper().scrollWidth).toBe(wrapper().clientWidth)
            expect(wrapper().hasAttribute('tabindex')).toBe(false)
        })

        it('looks the same as before if it fits', async () => {
            await setup(width)
            const sizes = []
            for (const attributes of ['', 'scrollable']) {
                const state = mount(
                    `<div v-if="on"><b-table ${attributes} :mobile-cards="false" :data="[{ a: 1 }]"
                        :columns="[{ field: 'a', label: 'A' }]" /></div>`,
                    { on: true },
                )
                await settle()
                const { width: tableWidth, height } = rect(part('table.table'))
                sizes.push([tableWidth, height, rect('.b-table').height])
                expect(wrapper().hasAttribute('tabindex')).toBe(false)
                state.on = false
                await nextTick()
            }
            expect(sizes[1]).toEqual(sizes[0])
        })

        it('keeps the overlay over all of a loading table', async () => {
            await setup(width)
            await mountTable('scrollable loading :mobile-cards="false"')
            wrapper().scrollLeft = dir === 'rtl' ? -300 : 300
            const box = rect(part('table.wrapper'))
            const overlay = rect(part('loading'))
            expect(overlay.left).toBeLessThanOrEqual(box.left)
            expect(overlay.right).toBeGreaterThanOrEqual(box.right)
            expect(overlay.height).toBeGreaterThanOrEqual(rect(part('table.table')).height - 1)
            const icon = rect(part('loading.icon'))
            expect(Math.abs(icon.left - (box.left + box.right) / 2)).toBeLessThan(2)
            expect(Math.abs(icon.top - (box.top + box.bottom) / 2)).toBeLessThan(2)
        })
    })

    it('keeps the size of a short table while it loads', async () => {
        await setup(1024)
        const attributes = 'scrollable sticky-header height="400" :mobile-cards="false"'
        const state = await mountTable(`${attributes} :loading="width === '599px'"`, {
            count: 1,
        })
        const { height } = rect('tbody tr')
        state.width = '599px'
        await settle()
        expect(rect('tbody tr').height).toBe(height)
        expect(rect(part('loading')).height).toBeGreaterThan(380)
    })

    it('keeps sticky columns and headers in view', async () => {
        await setup(1024)
        const state = await mountTable('scrollable sticky-header :mobile-cards="false"')
        state.columns = state.columns.map((column, index) => ({ ...column, sticky: index === 0 }))
        await settle()
        wrapper().scrollLeft = dir === 'rtl' ? -300 : 300
        wrapper().scrollTop = 100
        const box = rect(part('table.wrapper'))
        for (const cell of ['th', 'tbody td']) {
            const { left, right } = rect(cell)
            expect(Math.abs(dir === 'rtl' ? right - box.right : left - box.left)).toBeLessThan(3)
        }
        expect(Math.abs(rect('th').top - box.top)).toBeLessThan(3)
    })
})

describe('the tab stop of a scrollable table', () => {
    const violations = async () => {
        const result = await axe.run(find('#box'), {
            runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
        })
        return result.violations.map(({ id }) => id)
    }
    const stop = () =>
        ['tabindex', 'role', 'aria-label'].map((name) => wrapper().getAttribute(name))

    it('lets the keyboard scroll', async () => {
        await mountTable('scrollable')
        expect(stop()).toEqual(['0', 'group', 'Scrollable table'])
        find('#before').focus()
        await userEvent.keyboard('{Tab}')
        expect(document.activeElement).toBe(wrapper())
        await userEvent.keyboard('{ArrowRight}{ArrowRight}')
        await expect.poll(() => wrapper().scrollLeft).toBeGreaterThan(20)
        expect(await violations()).toEqual([])
    })

    it('has the name of the table', async () => {
        await mountTable('scrollable caption="People"')
        expect(stop()).toEqual(['0', 'group', 'People'])
    })

    it('is there for a sticky header too', async () => {
        const state = await mountTable('scrollable sticky-header height="100"')
        state.width = '1150px'
        await settle()
        expect(wrapper().scrollWidth).toBe(wrapper().clientWidth)
        expect(stop()[0]).toBe('0')
    })

    it('comes and goes with the room and the rows', async () => {
        const state = await mountTable('scrollable')
        state.width = '1150px'
        await expect.poll(stop).toEqual([null, null, null])
        state.width = '600px'
        await expect.poll(() => stop()[0]).toBe('0')
        state.rows = []
        state.columns = [{ field: 'a', label: 'A', sortable: false }]
        await expect.poll(() => stop()[0]).toBe(null)
    })

    it.each([
        ['focusable', false],
        ['checkable', false],
        ['', true],
    ])('is not needed with a control inside: "%s", sortable: %s', async (attributes, sortable) => {
        await mountTable(`scrollable ${attributes}`, { sortable })
        expect(stop()).toEqual([null, null, null])
        expect(await violations()).toEqual([])
    })

    it('leaves tables without the prop alone', async () => {
        const state = await mountTable('sticky-header')
        expect(stop()).toEqual([null, null, null])
        state.columns = state.columns.map((column) => ({ ...column, sticky: true }))
        await settle()
        expect(stop()).toEqual([null, null, null])
    })
})

describe.each(['b-dropdown', 'b-datepicker', 'b-tooltip'])('%s in the last row', (component) => {
    it.each([
        ['', false],
        ['append-to-body', true],
    ])('with "%s" is visible: %s', async (attribute, isVisible) => {
        const content = {
            'b-dropdown': `<b-dropdown ${attribute}><template #trigger><button>Open</button></template>
                <b-dropdown-item>One</b-dropdown-item><b-dropdown-item>Two</b-dropdown-item></b-dropdown>`,
            'b-datepicker': `<b-datepicker ${attribute} />`,
            'b-tooltip': `<b-tooltip position="is-bottom" label="Text" :animated="false" :auto-close="false" ${attribute}>
                <button>Open</button></b-tooltip>`,
        }[component]
        mount(
            `<div style="width: 600px"><b-table scrollable :data="[{}]">
                <b-table-column label="A" v-slot="{}"><div style="width: 200px; padding-left: 40px">
                    ${content}</div></b-table-column>
                <b-table-column label="B"><div style="width: 900px">Wide</div></b-table-column>
            </b-table></div>`,
        )
        await settle()
        const trigger = find('td button, td input')
        await userEvent[component === 'b-tooltip' ? 'hover' : 'click'](trigger)
        await settle(300)
        const menu = [
            ...document.querySelectorAll(
                anyPart('dropdown.menu', 'autocomplete.menu', 'tooltip.content'),
            ),
        ].find((element) => element.getBoundingClientRect().height > 0)!
        const isOnTop = () => {
            const { left, width, bottom } = menu.getBoundingClientRect()
            const top = document.elementFromPoint(left + width / 2, bottom - 14)
            return menu.contains(top)
        }
        expect(isOnTop()).toBe(isVisible)

        // and it follows the table
        const distance = () =>
            menu.getBoundingClientRect().left - trigger.getBoundingClientRect().left
        const before = distance()
        wrapper().scrollLeft = 20
        await expect.poll(() => Math.abs(distance() - before)).toBeLessThan(1)
    })
})

describe('the tab stop when the controls change, but not the size', () => {
    const mountRows = async (rows: object[], attributes = '') => {
        const state = mount(
            `<fieldset :disabled="isOff"><div style="width: 600px">
                <b-table scrollable ${attributes} :mobile-cards="false" :data="rows">
                    <b-table-column label="A" v-slot="{ row }"><div style="height: 40px; width: 900px">
                        <button v-if="row.button" :disabled="row.disabled">Edit</button>
                    </div></b-table-column>
                </b-table>
            </div></fieldset>`,
            { rows, isOff: false },
        )
        await settle()
        return state
    }
    const tabindex = () => wrapper().getAttribute('tabindex')
    const paged = 'paginated per-page="2"'
    const buttons = [{ button: true }, { button: true }]

    it('comes with a page without buttons', async () => {
        await mountRows([...buttons, {}, {}], paged)
        expect(tabindex()).toBe(null)
        find(part('pagination.button', 'direction:next')).click()
        await expect.poll(tabindex).toBe('0')
    })

    it('goes with a page with buttons', async () => {
        await mountRows([{}, {}, ...buttons], paged)
        expect(tabindex()).toBe('0')
        find(part('pagination.button', 'direction:next')).click()
        await expect.poll(tabindex).toBe(null)
    })

    it('follows buttons that are disabled', async () => {
        const row = { button: true, disabled: false }
        const state = await mountRows([row])
        expect(tabindex()).toBe(null)
        ;(state.rows[0] as typeof row).disabled = true
        await expect.poll(tabindex).toBe('0')
        ;(state.rows[0] as typeof row).disabled = false
        await expect.poll(tabindex).toBe(null)
    })

    it('follows a fieldset around the table', async () => {
        const state = await mountRows([{ button: true }])
        state.isOff = true
        await expect.poll(tabindex).toBe('0')
        state.isOff = false
        await expect.poll(tabindex).toBe(null)
    })

    it('follows the fieldset that the table has moved to', async () => {
        const state = mount(
            `<fieldset id="first"></fieldset><fieldset id="second" :disabled="isOff"></fieldset>
            <Teleport v-if="isReady" :to="to"><div style="width: 600px">
                <b-table scrollable :mobile-cards="false" :data="[{}]" :row-class="() => to">
                    <b-table-column label="A"><div style="width: 900px"><button>Edit</button></div></b-table-column>
                </b-table>
            </div></Teleport>`,
            { to: '#first', isOff: false, isReady: false },
        )
        await nextTick()
        state.isReady = true
        await settle()
        state.to = '#second'
        await settle()
        expect(tabindex()).toBe(null)
        state.isOff = true
        await expect.poll(tabindex).toBe('0')
    })
})
