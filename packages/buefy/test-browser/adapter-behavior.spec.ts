import { page, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { nextTick, type ComponentCustomProperties } from 'vue'

import { defineCssAdapter } from '../src'
import type { CssAdapterFunction, CssPartName } from '../src'
import { mount } from './mount'
import { addStyle } from './without-classes'
import './no-animations.css'

/*
 * The keyboard and the focus with the `cssAdapter` option. `without-classes.spec.ts` checks more
 * with no classes at all. Here the components themselves leave them out, and other names come in.
 */

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const focused = () => document.activeElement
const focusedText = () => focused()?.textContent?.trim()
const press = (...keys: string[]) =>
    userEvent.keyboard(keys.map((key) => (key.length > 1 ? `{${key}}` : key)).join(''))
const settle = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms))

const nothing: CssAdapterFunction = () => ''

/** Bootstrap has some of the names that Bulma has, for other elements. */
const bootstrapNames: Partial<Record<CssPartName, string>> = {
    dropdown: 'dropdown',
    'dropdown.menu': 'dropdown-menu show',
    'dropdown.item': 'dropdown-item',
    'autocomplete.menu': 'dropdown-menu show',
    'autocomplete.group': 'dropdown-header',
    'autocomplete.option': 'dropdown-item',
    'autocomplete.empty': 'dropdown-item disabled',
    modal: 'modal',
    button: 'btn',
}
const bootstrapLike: CssAdapterFunction = ({ name }) => bootstrapNames[name] ?? ''

describe.each([
    ['no classes', nothing],
    ['the names of Bootstrap', bootstrapLike],
])('with an adapter that gives %s', (_, cssAdapter) => {
    const show = <T extends object>(template: string, data?: T) => {
        // the page has the CSS of Bulma, which hides them without `is-active`
        addStyle('.modal, .dropdown-menu { display: block }')
        return mount(template, data ?? ({} as T), { cssAdapter: defineCssAdapter(cssAdapter) })
    }

    it.each(['', 'append-to-body'])('the keys of a dropdown work %s', async (body) => {
        show(
            `<b-dropdown aria-role="menu" ${body}>
                <template #trigger><button id="open">Open</button></template>
                <b-dropdown-item>Edit</b-dropdown-item>
                <b-dropdown-item separator />
                <b-dropdown-item has-link><a href="#a">Link</a></b-dropdown-item>
                <b-dropdown-item>Delete</b-dropdown-item>
            </b-dropdown>`,
        )
        $('#open').focus()
        await press('Enter')
        await settle()
        expect(focusedText()).toBe('Edit')
        await press('ArrowDown')
        expect(focusedText()).toBe('Link')
        await press('d')
        expect(focusedText()).toBe('Delete')
        await press('Escape')
        await settle()
        expect(focused()).toBe($('#open'))
    })

    // `v-show` hides it in `style`, which wins over the classes of an adapter
    it.each([
        [`['hover']`, ''],
        [`['hover']`, 'append-to-body'],
        [`['hover']`, ':mobile-modal="false"'],
        [`['click', 'hover']`, ''],
        [`['focus', 'hover']`, ''],
    ])('a dropdown with %s %s is only open under the mouse', async (triggers, attributes) => {
        show(
            `<p id="outside">Outside</p>
            <b-dropdown :triggers="${triggers}" ${attributes}>
                <template #trigger><button id="open">Open</button></template>
                <b-dropdown-item><span id="item">Edit</span></b-dropdown-item>
            </b-dropdown>`,
        )
        const isOpen = () => $('#item').checkVisibility()
        await userEvent.hover($('#outside'))
        await settle()
        expect(isOpen()).toBe(false)
        await userEvent.hover($('#open'))
        await expect.poll(isOpen).toBe(true)
        await userEvent.hover($('#outside'))
        await expect.poll(isOpen).toBe(false)
    })

    it('an inline dropdown is always open', async () => {
        show(
            `<b-dropdown inline :triggers="['hover']">
                <b-dropdown-item><span id="item">Edit</span></b-dropdown-item>
            </b-dropdown>`,
        )
        await settle()
        expect($('#item').checkVisibility()).toBe(true)
    })

    it.each(['', 'append-to-body'])('the list of an autocomplete follows %s', async (body) => {
        addStyle(
            `div:has(> [role="listbox"]) { position: relative; overflow: auto }
            [role="option"] { display: block }`,
        )
        const items = (name: string) => Array.from({ length: 20 }, (_item, i) => `${name}${i}`)
        show(
            `<b-autocomplete :data="data" group-field="name" group-options="items" open-on-focus
                max-height="100" selectable-header selectable-footer ${body}>
                <template #header>Header</template><template #footer>Footer</template>
            </b-autocomplete>`,
            {
                data: [
                    { name: 'A', items: items('a') },
                    { name: 'B', items: items('b') },
                ],
            },
        )
        await userEvent.click($('input'))
        await settle()
        const expectVisible = (text: string) => {
            const option = $('[aria-selected="true"]')
            expect(option.textContent?.trim()).toBe(text)
            const { top, bottom } = option.getBoundingClientRect()
            const list = $('[role="listbox"]').parentElement!.getBoundingClientRect()
            expect(top).toBeGreaterThanOrEqual(list.top - 1)
            expect(bottom).toBeLessThanOrEqual(list.bottom + 1)
        }
        await press('ArrowDown')
        expectVisible('Header')
        await press(...Array(25).fill('ArrowDown'))
        expectVisible('b4')
        await press(...Array(20).fill('ArrowDown'))
        expectVisible('Footer')
        await press('ArrowUp', 'Enter')
        await expect.poll(() => $<HTMLInputElement>('input').value).toBe('b19')
    })

    it('a field labels and describes its control', async () => {
        show(
            `<b-field label="Name" type="is-danger" message="Wrong"><b-input icon-right="home" icon-right-clickable /></b-field>`,
        )
        await nextTick()
        await userEvent.click($('label'))
        const input = $('input')
        expect(focused()).toBe(input)
        expect(input.getAttribute('aria-invalid')).toBe('true')
        const message = document.getElementById(input.getAttribute('aria-describedby')!)
        expect(message?.textContent).toContain('Wrong')
        await press('Tab')
        expect(focused()?.getAttribute('role')).toBe('button')
        await press('Enter')
        await settle()
        expect(focused()?.getAttribute('role')).toBe('button')
    })

    it('a modal keeps the focus, closes and gives it back', async () => {
        const state = show(
            `<b-button id="open" @click="isOpen = true">Open</b-button>
            <b-modal v-model="isOpen" :can-cancel="['escape', 'x']"><b-button id="inner">In</b-button></b-modal>`,
            { isOpen: false },
        )
        $('#open').focus()
        await press('Enter')
        await expect.poll(() => $('#inner')).not.toBeNull()
        await settle()
        await press('Tab')
        expect(focused()).toBe($('#inner'))
        await press('Tab')
        expect(focused()?.getAttribute('aria-label')).toBe('close')
        await press('Tab')
        expect(focused()).toBe($('#inner'))
        await press('Escape')
        await expect.poll(() => state.isOpen).toBe(false)
        await expect.poll(focused).toBe($('#open'))
    })

    it('Space and the arrow keys change what is chosen', async () => {
        const state = show(
            `<b-checkbox v-model="isChecked">A</b-checkbox><b-switch v-model="isOn">B</b-switch>
            <b-radio-button v-model="letter" name="l" native-value="a">A</b-radio-button>
            <b-radio-button v-model="letter" name="l" native-value="b">B</b-radio-button>
            <b-numberinput v-model="count" />`,
            { isChecked: false, isOn: false, letter: 'a', count: 1 },
        )
        await press('Tab', ' ', 'Tab', ' ', 'Tab', 'ArrowDown')
        expect(state).toMatchObject({ isChecked: true, isOn: true, letter: 'b' })
        await press('Tab', 'Tab', 'Tab', 'Enter')
        expect(focused()?.getAttribute('aria-label')).toBe('Increase')
        expect(state.count).toBe(2)
    })

    it('a notice gets the clicks', async () => {
        const state = show(
            `<b-button id="open" @click="open($buefy)">Open</b-button><p>{{ count }}</p>`,
            {
                count: 0,
                open: ({ snackbar }: ComponentCustomProperties['$buefy']) => {
                    snackbar.open({
                        message: 'Deleted',
                        actionText: 'Undo',
                        indefinite: true,
                        onAction: () => state.count++,
                    })
                },
            },
        ) as { count: number }
        await userEvent.click($('#open'))
        const undo = page.getByRole('button', { name: 'Undo' })
        await expect.element(undo).toBeVisible()
        await settle()
        await userEvent.click(undo)
        await expect.element(undo).not.toBeInTheDocument()
        expect(state.count).toBe(1)
    })

    it('a loading in a container closes with Escape', async () => {
        const state = show(
            `<div style="position: relative"><b-loading v-model="isOpen" can-cancel :is-full-page="false" /></div>`,
            { isOpen: true },
        )
        await settle()
        await press('Escape')
        await expect.poll(() => state.isOpen).toBe(false)
    })

    it.each(['', 'attached'])(
        'the close button of a tag works with the keys %s',
        async (attached) => {
            const state = show(
                `<b-tag v-if="isOpen" closable ${attached} @close="isOpen = false">A</b-tag>`,
                { isOpen: true },
            )
            await press('Tab')
            expect(focused()?.getAttribute('aria-label')).toBe('Remove')
            await press('Enter')
            await expect.poll(() => state.isOpen).toBe(false)
        },
    )
})
