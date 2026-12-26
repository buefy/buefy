import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'

/*
 * Where the list of an autocomplete opens. The B numbers are those of the comparison with
 * Dropdown in #4649.
 */

const createItems = () => Array.from({ length: 20 }, (_, index) => `Item ${index}`)

const resize = async (width: number, height: number) => {
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(width, height)
}
const list = () => document.querySelector<HTMLElement>('.dropdown-menu')!
const inputRect = () =>
    document.querySelector('.input, .taginput-container')!.getBoundingClientRect()
/** Waits until the list has moved: some of that takes a few ticks, or an event of the window. */
const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    await new Promise(requestAnimationFrame)
}
const side = () => {
    const { top, bottom, height } = list().getBoundingClientRect()
    if (height === 0) return 'hidden'
    const input = inputRect()
    if (bottom <= input.top + 2) return 'above'
    if (top >= input.bottom - 2) return 'below'
    return `covers the input: ${top} to ${bottom}, input ${input.top} to ${input.bottom}`
}
const focus = async () => {
    await userEvent.click(document.querySelector('input')!)
    await settle()
}

// a page with 1000px above and below the input
const at = (top: number, attributes: string, component = 'b-autocomplete') => {
    const autocomplete = component === 'b-taginput' ? 'autocomplete' : ''
    const template = `
        <div style="height: 1000px"></div>
        <${component} ${autocomplete} :data="data" open-on-focus ${attributes} />
        <div style="height: 1000px"></div>`
    return {
        template,
        scroll: async () => {
            window.scrollBy(0, inputRect().top - top)
            await settle()
        },
    }
}

const variants = ['b-autocomplete', 'b-taginput'].flatMap((component) => [
    { component, append: '' },
    { component, append: 'append-to-body' },
])

describe.each(variants)('$component $append', ({ component, append }) => {
    it('stays on its side when the window changes (B1)', async () => {
        await resize(1200, 700)
        const { template, scroll } = at(600, append, component)
        mount(template, { data: createItems() })
        await scroll()
        await focus()
        expect(side()).toBe('above')
        for (const height of [690, 700, 690]) {
            await page.viewport(1200, height)
            await settle()
            expect(side()).toBe('above')
        }
    })

    it('stays on its side when the page scrolls (B1)', async () => {
        await resize(1200, 700)
        const { template, scroll } = at(600, append, component)
        mount(template, { data: createItems() })
        await scroll()
        await focus()
        for (const distance of [5, 5, 300]) {
            window.scrollBy(0, distance)
            await settle()
            expect(side()).toBe('above')
        }
    })

    it('chooses the side when the data loads (B2)', async () => {
        await resize(1200, 700)
        const { template, scroll } = at(600, append, component)
        const state = mount(template, { data: [] as string[] })
        await scroll()
        await focus()
        await userEvent.keyboard('i')
        expect(side()).toBe('hidden')
        state.data = createItems()
        await settle()
        expect(side()).toBe('above')
        expect(list().getBoundingClientRect().top).toBeGreaterThan(0)

        // fewer items would fit below
        state.data.splice(1)
        await settle()
        expect(side()).toBe('above')
        expect(inputRect().top - list().getBoundingClientRect().bottom).toBeLessThan(2)
    })

    it('opens where there is more room if it fits nowhere (B3)', async () => {
        await resize(1200, 260)
        const { template, scroll } = at(60, append, component)
        mount(template, { data: createItems() })
        await scroll()
        await focus()
        expect(side()).toBe('below')
    })

    it('chooses the side again when it opens again', async () => {
        await resize(1200, 700)
        const { template, scroll } = at(600, append, component)
        mount(template, { data: createItems() })
        await scroll()
        await focus()
        expect(side()).toBe('above')
        await userEvent.keyboard('{Escape}')
        await expect.poll(side).toBe('hidden')
        window.scrollBy(0, 400)
        await userEvent.keyboard('{ArrowDown}')
        await settle()
        expect(side()).toBe('below')
    })

    it('chooses the side for the items, not for the empty slot', async () => {
        await resize(1200, 700)
        const { template, scroll } = at(560, append, component)
        const state = mount(
            template.replace(
                ' />',
                '><template #empty>None</template></$>'.replace('$', component),
            ),
            {
                data: [] as string[],
            },
        )
        await scroll()
        await focus()
        expect(side()).toBe('below')
        state.data = createItems()
        await settle()
        expect(side()).toBe('above')
    })
})

it('chooses the side with the final width of the list', async () => {
    // in the body, the list of a hidden input is too narrow, so its text is very high
    const state = mount(
        `<div v-show="shown" style="margin-top: 600px; width: 600px">
            <b-autocomplete :data="['Vue']" open-on-focus append-to-body>
                <div style="white-space: normal">{{ 'some words '.repeat(15) }}</div>
            </b-autocomplete>
        </div>`,
        { shown: false },
    )
    state.shown = true
    await settle()
    await focus()
    expect(side()).toBe('below')
})

describe.each(['b-autocomplete', 'b-taginput'])(
    '%s with a fixed position in the body',
    (component) => {
        it.each(['top', 'bottom'])('opens at the %s (B4)', async (position) => {
            const { template, scroll } = at(
                400,
                `append-to-body dropdown-position="${position}"`,
                component,
            )
            mount(template, { data: createItems() })
            await scroll()
            await focus()
            expect(side()).toBe(position === 'top' ? 'above' : 'below')
        })

        it.each(['top', 'bottom'])(
            'opens at the %s of an input that was hidden (B4)',
            async (position) => {
                // without scrolling, which would place the list too
                const { template } = at(
                    400,
                    `append-to-body dropdown-position="${position}"`,
                    component,
                )
                const state = mount(
                    `<div v-show="shown" style="margin-left: 50px">${template.replace(/1000px/g, '300px')}</div>`,
                    { data: createItems(), shown: false },
                )
                state.shown = true
                await settle()
                await focus()
                expect(side()).toBe(position === 'top' ? 'above' : 'below')
                expect(list().getBoundingClientRect().left).toBeCloseTo(inputRect().left, 0)
                expect(list().getBoundingClientRect().width).toBeCloseTo(inputRect().width, -1)
            },
        )

        it('moves to the body when that is turned on later (B4)', async () => {
            const { template, scroll } = at(
                400,
                ':append-to-body="inBody" dropdown-position="bottom"',
                component,
            )
            const state = mount(template, { data: createItems(), inBody: false })
            // not before scrolling, which would move the list too
            await scroll()
            state.inBody = true
            await focus()
            expect(list().closest('.autocomplete')!.parentElement).toBe(document.body)
            expect(side()).toBe('below')
        })
    },
)
