import { describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { mount } from './mount'
import { anyPart, part } from '../test-adapters/parts'

/* The keyboard must not lose its place in a form when a control changes under it. */

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
    document.querySelector<T>(selector)!
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
const focused = () => document.activeElement
/** Longer than it takes to update the page and to move the focus. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 100))

describe('Taginput at `maxtags`', () => {
    const template = `<b-taginput v-model="tags" :maxtags="2" ATTRIBUTES /><button class="after">After</button>`
    const mountTags = (attributes = '', tags = ['a']) =>
        mount(template.replace('ATTRIBUTES', attributes), { tags })
    const closeButtons = () => all(`${part('taginput')} [role="button"]`)

    const box = () => $(part('taginput.container'))
    const ring = (element: Element) => {
        const { boxShadow, borderColor } = getComputedStyle(element)
        return [boxShadow, borderColor]
    }

    it.each(['', 'attached'])('moves the focus to the box and back %s', async (attributes) => {
        const state = mountTags(attributes)
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard('b{Enter}')
        await expect.poll(focused).toBe(box())
        expect(state.tags).toEqual(['a', 'b'])

        await userEvent.keyboard('{Tab}{Tab}')
        expect(focused()).toBe(closeButtons()[1])
        await userEvent.keyboard('{Backspace}')
        await expect.poll(() => state.tags).toEqual(['a'])
        await expect.poll(focused).toBe($(`${part('taginput')} input`))
        // the tags are no Tab stops while Backspace in the input removes them
        expect(closeButtons()[0].hasAttribute('tabindex')).toBe(false)

        await userEvent.keyboard('c{Enter}')
        await expect.poll(focused).toBe(box())
        expect(state.tags).toEqual(['a', 'c'])
    })

    it.each([
        ['Enter', '', 'b{Enter}', '{Enter}{Enter}'],
        ['Space', `:confirm-keys="[' ']"`, 'b[Space]', '[Space][Space]'],
        [
            'Enter in a list in the body',
            `autocomplete append-to-body open-on-focus :data="['b', 'bc']"`,
            'b{ArrowDown}{Enter}',
            '{Enter}{Enter}',
        ],
    ])('keeps the last tag when %s is pressed again', async (_, attributes, add, again) => {
        const state = mountTags(attributes)
        document.body.style.minHeight = '300vh'
        onTestFinished(() => {
            document.body.style.removeProperty('min-height')
        })
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard(add)
        await userEvent.keyboard(again)
        await settle()
        expect(state.tags).toEqual(['a', 'b'])
        expect(focused()).toBe(box())
        // Space scrolls a page if nothing uses it
        expect(window.scrollY).toBe(0)
    })

    it('has a name', async () => {
        mountTags('aria-label="Letters"')
        expect(box().hasAttribute('role')).toBe(false)
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard('b{Enter}')
        await expect.poll(focused).toBe(box())
        await expect.element(page.getByRole('group', { name: 'Letters, a, b' })).toBeVisible()
    })

    it('has the ring of the input', async () => {
        mountTags()
        const none = ring(box())
        await userEvent.click($(`${part('taginput')} input`))
        await expect.poll(() => ring(box())).not.toEqual(none)
        await new Promise((resolve) => setTimeout(resolve, 400)) // the transition
        const expected = ring(box())
        await userEvent.keyboard('b{Enter}')
        await expect.poll(focused).toBe(box())
        await expect.poll(() => ring(box())).toEqual(expected)
    })

    it.each(['', 'append-to-body'])('keeps it after a click on an option %s', async (place) => {
        const state = mountTags(`autocomplete open-on-focus :data="['b']" ${place}`)
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.click(page.getByRole('option', { name: 'b' }))
        await settle()
        expect(state.tags).toEqual(['a', 'b'])
        expect(focused()).toBe(box())
    })

    it('keeps it without crosses', async () => {
        mountTags(':closable="false"')
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard('b{Enter}')
        await expect.poll(focused).toBe(box())
        await userEvent.keyboard('{Tab}')
        expect(focused()).toBe($('.after'))
    })

    const isInInput = () => !!focused()?.matches(`${part('taginput')} input`)
    it.each([
        ['the first cross', '', () => closeButtons()[0]],
        ['the next field', ':closable="false"', () => $('#after')],
    ])('goes on to %s in a modal', async (_, attributes, next) => {
        mount(
            `<b-modal :model-value="true" trap-focus><input id="first" />
                <b-taginput v-model="tags" :maxtags="2" ${attributes} />
                <input id="after" /><button id="save">Save</button></b-modal>`,
            { tags: ['a'] },
        )
        await expect.poll(() => !!$(`${part('taginput')} input`)?.checkVisibility()).toBe(true)
        await settle()
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard('b{Enter}')
        await expect.poll(focused).toBe(box())
        await userEvent.keyboard('{Tab}')
        expect(focused()).toBe(next())
        box().focus()
        await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
        expect(focused()).toBe($('#first'))
    })

    it('goes from the title of a modal to its first field', async () => {
        mount(`<b-modal :model-value="true" trap-focus><h1 tabindex="-1">Title</h1>
            <input id="first" /><button id="save">Save</button></b-modal>`)
        await expect.poll(() => !!$('#first')?.checkVisibility()).toBe(true)
        await settle()
        for (const start of ['h1', part('modal')]) {
            $(start).focus()
            expect(focused()).toBe($(start))
            await userEvent.keyboard('{Tab}')
            expect(focused()).toBe($('#first'))
        }
    })

    const limited = `<b-taginput v-model="tags" :maxtags="max" />`

    it.each(['a cross', 'the box'])('goes from %s to the input that comes back', async (from) => {
        const state = mount(limited, { tags: ['a', 'b'], max: 2 })
        ;(from === 'the box' ? box() : closeButtons()[1]).focus()
        state.max = 3
        await expect.poll(isInInput).toBe(true)
    })

    it('keeps it when the app removes another tag', async () => {
        const state = mount(limited, { tags: ['a', 'b', 'c'], max: 2 })
        closeButtons()[2].focus()
        state.tags = ['b', 'c']
        await settle()
        expect(focused()).toBe(box())
        state.tags = ['c']
        await expect.poll(isInInput).toBe(true)
    })

    it('does not take a button of the app for a cross', async () => {
        const state = mount(
            `<b-taginput v-model="tags" :maxtags="1.5"><template #tag="{ tag }">
                <span role="button" tabindex="0">{{ tag }}</span>
            </template></b-taginput>`,
            { tags: ['a', 'b', 'c'] },
        )
        const crosses = () => all(`${part('taginput')} ${part('tag.close')}`)
        crosses()[1].focus()
        await userEvent.keyboard('{Enter}')
        await expect.poll(() => state.tags).toEqual(['a', 'c'])
        await settle()
        expect(focused()).toBe(crosses()[1])
    })

    it('stays on the tags while there are too many', async () => {
        const state = mountTags('', ['a', 'b', 'c', 'd'])
        await userEvent.keyboard('{Tab}')
        expect(focused()).toBe(closeButtons()[0])
        await userEvent.keyboard('{Enter}')
        await expect.poll(() => state.tags).toEqual(['b', 'c', 'd'])
        await settle()
        expect(focused()).toBe(closeButtons()[0])
    })

    it.each([
        ['', 'b{Tab}'],
        [`autocomplete open-on-focus :data="['b', 'bc']"`, 'b{ArrowDown}{Tab}'],
    ])('lets Tab add the last tag and go on %s', async (attributes, keys) => {
        const state = mountTags(attributes)
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard(keys)
        await settle()
        expect(state.tags).toEqual(['a', 'b'])
        expect(focused()).toBe($('.after'))
    })

    it('leaves the focus where a click moves it', async () => {
        const state = mountTags()
        await userEvent.click($(`${part('taginput')} input`))
        await userEvent.keyboard('b')
        await userEvent.click($('.after'))
        await settle()
        expect(state.tags).toEqual(['a', 'b'])
        expect($(part('taginput')).contains(focused())).toBe(false)
    })

    it('does not open the keyboard of a phone after a click on a cross', async () => {
        const state = mountTags('', ['a', 'b'])
        await userEvent.click(closeButtons()[0])
        await settle()
        expect(state.tags).toEqual(['b'])
        expect(focused()).not.toBe($(`${part('taginput')} input`))
    })
})

describe('Upload', () => {
    const outline = (selector: string) => {
        const { outlineStyle, outlineWidth } = getComputedStyle($(selector))
        return outlineStyle === 'none' ? 'none' : `${outlineWidth} ${outlineStyle}`
    }

    it.each([
        [
            'a button',
            '<b-upload class="file-label"><span class="file-cta">Choose</span></b-upload>',
        ],
        ['a drop zone', '<b-upload drag-drop>Drop</b-upload>'],
    ])('shows the keyboard focus on %s', async (_, template) => {
        mount(template)
        expect(outline(part('upload'))).toBe('none')
        await userEvent.keyboard('{Tab}')
        expect(focused()).toBe($(`${part('upload')} input`))
        expect(outline(part('upload'))).toBe('2px solid')
    })

    it('keeps the shape of a rounded one', async () => {
        mount('<b-upload rounded>Choose</b-upload>')
        const { borderRadius } = getComputedStyle($(part('upload')))
        await userEvent.keyboard('{Tab}')
        expect(focused()).toBe($(`${part('upload')} input`))
        expect(getComputedStyle($(part('upload'))).borderRadius).toBe(borderRadius)
    })
})

describe('Numberinput at its limit', () => {
    const buttons = () => all(`${part('numberinput')} button`) as HTMLButtonElement[]

    const limits: [name: string, index: number, other: number, limit: number][] = [
        ['maximum', 1, 0, 3],
        ['minimum', 0, 1, 1],
    ]

    it.each(limits)('keeps the focus on the button at the %s', async (_, index, other, limit) => {
        const state = mount(`<b-numberinput v-model="value" :min="1" :max="3" />`, { value: 2 })
        const button = buttons()[index]
        button.focus()
        await userEvent.keyboard('{Enter}')
        await settle()
        expect(state.value).toBe(limit)
        expect(focused()).toBe(button)
        expect(button.getAttribute('aria-disabled')).toBe('true')

        // the window loses the focus, but the button is still the active element
        button.dispatchEvent(new FocusEvent('blur'))
        await settle()
        expect(focused()).toBe(button)
        expect(button.disabled).toBe(false)

        await userEvent.keyboard('{Enter}[Space]')
        await settle()
        expect(state.value).toBe(limit)

        buttons()[other].focus()
        await settle()
        expect(button.disabled).toBe(true)
        expect(button.hasAttribute('aria-disabled')).toBe(false)
    })

    it.each(limits)('keeps the ring of the focus at the %s', async (_, index) => {
        mount(`<b-numberinput :model-value="2" :min="1" :max="3" />`)
        const button = buttons()[index]
        button.focus()
        await userEvent.keyboard('{Shift}') // so that the focus is one of the keyboard
        await new Promise((resolve) => setTimeout(resolve, 400)) // the transition
        const { boxShadow, borderColor } = getComputedStyle(button)
        expect(boxShadow).toContain('3px')
        await userEvent.keyboard('{Enter}')
        await settle()
        expect(getComputedStyle(button.firstElementChild!).opacity).toBe('0.5')

        // the ring stays, and isn't faded
        await new Promise((resolve) => setTimeout(resolve, 400))
        expect(getComputedStyle(button)).toMatchObject({ boxShadow, borderColor, opacity: '1' })
    })

    it('is disabled right after a click', async () => {
        const state = mount(`<b-numberinput v-model="value" :max="3" />`, { value: 2 })
        await userEvent.click(buttons()[1])
        await settle()
        expect(state.value).toBe(3)
        expect(buttons()[1].disabled).toBe(true)
    })
})

describe.each(['timepicker', 'clockpicker', 'datepicker'])('%s', (name) => {
    const isOpen = () => !!$(anyPart('dropdown.menu', 'autocomplete.menu'))?.checkVisibility()

    it('stays closed when Enter was pressed before it had the focus', async () => {
        mount(
            `<form @submit.prevent><b-${name} ref="picker" editable required />
            <button class="next" type="button" @click="$refs.picker.focus()">Next</button></form>`,
        )
        $('.next').focus()
        await userEvent.keyboard('{Enter}')
        await expect.poll(focused).toBe($('input'))
        await settle()
        expect(isOpen()).toBe(false)

        await userEvent.keyboard('{Enter}')
        await expect.poll(isOpen).toBe(true)
    })

    it('stays closed when the browser finds it empty', async () => {
        mount(`<form><b-${name} editable required /><button class="next">Next</button></form>`)
        $('.next').focus()
        await userEvent.keyboard('{Enter}')
        await expect.poll(focused).toBe($('input'))
        await settle()
        expect(isOpen()).toBe(false)
    })
})
