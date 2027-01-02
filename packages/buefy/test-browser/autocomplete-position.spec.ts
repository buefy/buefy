import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'
import { defineComponent, markRaw } from 'vue'

import { BAutocomplete } from '../src'
import { mount } from './mount'
import { part } from '../test-adapters/parts'

/*
 * Where the list of an autocomplete opens. The B numbers are those of the comparison with
 * Dropdown in #4649.
 */

const createItems = () => Array.from({ length: 20 }, (_, index) => `Item ${index}`)

const resize = async (width: number, height: number) => {
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(width, height)
}
const list = () => document.querySelector<HTMLElement>(part('autocomplete.menu'))!
const inputRect = () =>
    document
        .querySelector(`${part('input')}, ${part('taginput.container')}`)!
        .getBoundingClientRect()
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
        await expect.poll(side, { timeout: 1000 }).toBe('above')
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
        await expect.poll(side, { timeout: 1000 }).toBe('above')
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
            template.replace(' />', `><template #empty>None</template></${component}>`),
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

it('moves up once if the list grows, and never back', async () => {
    await resize(1200, 700)
    const STATES = ['Nevada', ...Array.from({ length: 49 }, (_, index) => `State ${index} N`)]
    const state = mount(
        `<div style="height: 500px"></div>
        <b-autocomplete v-model="name" :data="states.filter((s) => s.includes(name))" />`,
        { name: 'Nevada', states: STATES },
    )
    await userEvent.click(document.querySelector('input')!)
    await userEvent.keyboard('{Backspace}')
    await settle()
    expect(side()).toBe('below')
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}')
    expect(state.name).toBe('N')
    await settle()
    expect(side()).toBe('above')
    await userEvent.keyboard('evada')
    await settle()
    expect(side()).toBe('above')
})

it.each(['', 'append-to-body'])('stays below when only the page moves %s', async (append) => {
    await resize(1200, 700)
    const { template, scroll } = at(300, append)
    const state = mount(template, { data: createItems() })
    await scroll()
    await focus()
    expect(side()).toBe('below')
    window.scrollBy(0, -250)
    await page.viewport(1200, 690)
    await settle()
    expect(side()).toBe('below')
    // still too high for the room below, but it didn't grow
    state.data = createItems().slice(0, 4)
    await settle()
    expect(side()).toBe('below')
})

it('causes no ResizeObserver error when the input gets another width', async () => {
    const errors: string[] = []
    const onError = (event: ErrorEvent) => errors.push(event.message)
    window.addEventListener('error', onError)
    onTestFinished(() => window.removeEventListener('error', onError))

    const { template, scroll } = at(300, 'append-to-body')
    const state = mount(`<div :style="{ width }">${template}</div>`, {
        data: createItems().slice(0, 1),
        width: '400px',
    })
    await scroll()
    await focus()
    state.width = '300px'
    await settle()
    state.data = createItems()
    await settle()
    expect(side()).toBe('below')
    expect(errors).toEqual([])
})

it('moves up when an image in the list loads', async () => {
    await resize(1200, 700)
    const { template, scroll } = at(560, 'append-to-body')
    mount(template.replace(' />', '><template #footer><img></template></b-autocomplete>'), {
        data: ['Vue'],
    })
    await scroll()
    await focus()
    expect(side()).toBe('below')
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="120"></svg>'
    document.querySelector('img')!.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
    await expect.poll(side).toBe('above')
})

describe('does not freeze the page', () => {
    it('with the old viewport check in a component that extends it', async () => {
        let calls = 0
        const extended = defineComponent({
            extends: BAutocomplete,
            methods: {
                async calcDropdownInViewportVertical() {
                    // ends the loop of a failing test
                    if (++calls > 200) return
                    await this.$nextTick()
                    const list = this.$refs.dropdown as Element | undefined
                    if (!list) return
                    const { top, bottom } = list.getBoundingClientRect()
                    this.isListInViewportVertically = top >= 0 && bottom <= window.innerHeight
                    if (this.appendToBody) this.updateAppendToBody()
                },
            },
        })
        await resize(1200, 700)
        const { template, scroll } = at(600, ':is="extended" append-to-body', 'component')
        mount(template, { data: createItems(), extended: markRaw(extended) })
        await scroll()
        await focus()
        expect(side()).toBe('above')
        expect(calls).toBeLessThan(10)
    })

    it('with a slot that has another height in each update', async () => {
        let updates = 0
        const height = () => {
            // ends the loop of a failing test
            if (updates < 1000) updates++
            return `${20 + (updates % 2) * 20}px`
        }
        await resize(1200, 700)
        const { template, scroll } = at(600, 'append-to-body')
        const header = '<template #header><div :style="{ height: height() }"></div></template>'
        mount(template.replace(' />', `>${header}</b-autocomplete>`), {
            data: createItems().slice(0, 2),
            height,
        })
        await scroll()
        await focus()
        expect(updates).toBeLessThan(100)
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
            expect(list().closest(part('autocomplete'))!.parentElement).toBe(document.body)
            expect(side()).toBe('below')
        })
    },
)
