import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { nextTick, type ComponentCustomProperties } from 'vue'

import { mount } from './mount'
import { addStyle, removeClasses } from './without-classes'
import './no-animations.css'

/*
 * The scripts of Buefy must not need the classes, which are only there for the look. An app can
 * replace them, and nothing would report that the keyboard stopped working.
 */

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const focused = () => document.activeElement
const focusedText = () => focused()?.textContent?.trim()
const press = (...keys: string[]) =>
    userEvent.keyboard(keys.map((key) => (key.length > 1 ? `{${key}}` : key)).join(''))
const settle = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms))

describe('Dropdown', () => {
    const open = async (attributes: string, content: string, key = 'Enter') => {
        mount(
            `<b-dropdown ${attributes}>
                <template #trigger><button id="open">Open</button></template>${content}
            </b-dropdown>`,
        )
        $('#open').focus()
        await press(key)
        await settle()
    }
    const items = ['Edit', 'Copy', 'Delete']
        .map((text) => `<b-dropdown-item value="${text}">${text}</b-dropdown-item>`)
        .join('')

    it.each(['', 'append-to-body'])('keys move the focus between the items %s', async (body) => {
        removeClasses()
        await open(body, items)
        expect(focusedText()).toBe('Edit')
        await press('ArrowDown')
        expect(focusedText()).toBe('Copy')
        await press('End')
        expect(focusedText()).toBe('Delete')
        await press('c')
        expect(focusedText()).toBe('Copy')
        await press('Escape')
        await settle()
        expect(focused()).toBe($('#open'))
    })

    it('goes to the link of an item', async () => {
        removeClasses()
        await open(
            '',
            `<b-dropdown-item has-link><a href="#a">Link</a></b-dropdown-item>
            <b-dropdown-item custom>Custom</b-dropdown-item>`,
        )
        expect(focused()?.getAttribute('href')).toBe('#a')
        await press('ArrowDown')
        expect(focusedText()).toBe('Custom')
    })

    it('starts at the selected item of a listbox', async () => {
        removeClasses()
        await open('aria-role="listbox" model-value="Copy"', items)
        expect(focusedText()).toBe('Copy')
    })

    it('leaves the items and the trigger of a menu inside to that menu', async () => {
        removeClasses()
        await open(
            '',
            `<b-dropdown-item>First</b-dropdown-item>
            <b-dropdown inline><b-dropdown-item>Inner</b-dropdown-item></b-dropdown>
            <b-dropdown :trigger-tabindex="-1">
                <template #trigger><input id="inner" aria-label="Inner"></template>
            </b-dropdown>
            <b-dropdown-item>Last</b-dropdown-item>`,
        )
        expect(focusedText()).toBe('First')
        await press('ArrowDown')
        expect(focusedText()).toBe('Last')
        $('#inner').focus()
        await press('ArrowDown')
        expect(focused()).toBe($('#inner'))
    })

    it('goes from a search field to the items and back', async () => {
        removeClasses()
        await open(
            '',
            `<b-dropdown-item custom :focusable="false"><b-input aria-label="Search" /></b-dropdown-item>${items}`,
        )
        expect(focused()).toBe($('input'))
        await press('ArrowDown')
        expect(focusedText()).toBe('Edit')
        await press('ArrowUp')
        expect(focused()).toBe($('input'))
    })

    it('leaves a field in an item to that item', async () => {
        removeClasses()
        await open('', `${items}<b-dropdown-item>Name <input id="inner"></b-dropdown-item>`)
        $('#inner').focus()
        await press('ArrowDown')
        expect(focused()).toBe($('#inner'))
    })

    it('starts in a search without results, also if it has a button to clear it', async () => {
        removeClasses()
        await open(
            '',
            `<b-dropdown-item custom :focusable="false">
                <b-input aria-label="Search" icon-right="close" icon-right-clickable />
            </b-dropdown-item>`,
        )
        expect(focused()).toBe($('input'))
    })

    it('still finds items that an app has written itself', async () => {
        await open(
            '',
            `<a class="dropdown-item" tabindex="0">Own</a>${items}
            <div class="has-link"><a href="#own">Own link</a></div>`,
        )
        expect(focusedText()).toBe('Own')
        await press('ArrowDown')
        expect(focusedText()).toBe('Edit')
        await press('End')
        expect(focusedText()).toBe('Own link')
    })
})

describe('Autocomplete', () => {
    const list = () => $('[role="listbox"]').parentElement!
    const data = (name: string) => Array.from({ length: 30 }, (_, index) => `${name} ${index}`)
    const open = async (attributes: string, slots = '') => {
        removeClasses()
        addStyle(
            `div:has(> [role="listbox"]) { position: relative; overflow: auto }
            [role="option"] { display: block }`,
        )
        const state = mount(
            `<b-autocomplete :data="data" open-on-focus max-height="100" ${attributes}>${slots}</b-autocomplete>`,
            { data: data('Old'), count: 0 },
        )
        await userEvent.click($('input'))
        await settle()
        return state
    }
    const isVisible = (element: Element) => {
        const { top, bottom } = element.getBoundingClientRect()
        const box = list().getBoundingClientRect()
        return top >= box.top - 1 && bottom <= box.bottom + 1
    }

    it.each(['', 'append-to-body'])('the list follows the arrow keys %s', async (body) => {
        await open(body)
        await press(...Array(20).fill('ArrowDown'))
        const option = $('[aria-selected="true"]')
        expect(option.textContent?.trim()).toBe('Old 19')
        expect(isVisible(option)).toBe(true)
    })

    it('the list follows them to a header and a footer', async () => {
        await open(
            'selectable-header selectable-footer',
            '<template #header>Header</template><template #footer>Footer</template>',
        )
        await press(...Array(31).fill('ArrowDown'))
        const footer = $('[aria-selected="true"]')
        expect(footer.textContent?.trim()).toBe('Old 29')
        expect(isVisible(footer)).toBe(true)
        await press('ArrowDown')
        expect($('[aria-selected="true"]').textContent?.trim()).toBe('Footer')
        expect(isVisible($('[aria-selected="true"]'))).toBe(true)
        await press(...Array(31).fill('ArrowUp'))
        expect($('[aria-selected="true"]').textContent?.trim()).toBe('Header')
        expect(isVisible($('[aria-selected="true"]'))).toBe(true)
    })

    it('shows the first item of a new search', async () => {
        const state = await open('keep-first')
        await press('n')
        list().scrollTop = 300
        state.data = data('New')
        await settle()
        expect(isVisible($('[aria-selected="true"]'))).toBe(true)
    })

    it('tells when the end of the list is reached', async () => {
        const state = await open(
            'check-infinite-scroll @infinite-scroll="count++"',
            '<template #footer>Footer</template>',
        )
        list().scrollTop = 200
        await settle()
        expect(state.count).toBe(0)
        list().scrollTop = list().scrollHeight
        await expect.poll(() => state.count).toBeGreaterThan(0)
    })
})

describe('Field', () => {
    it.each([
        ['<b-input />', true],
        ['<b-input type="textarea" />', true],
        ['<b-select />', true],
        ['<b-button>Save</b-button>', true],
        ['<b-taginput />', true],
        ['<b-otpinput />', true],
        ['<b-slider />', true],
        ['<b-checkbox-button native-value="a">A</b-checkbox-button>', true],
        ['<b-radio-button native-value="a">A</b-radio-button>', true],
        ['<b-checkbox>A</b-checkbox>', false],
        ['Text', false],
    ])('aligns the label with %s: %s', async (content, isAligned) => {
        removeClasses(['is-normal'])
        mount(`<b-field horizontal label="Label">${content}</b-field>`)
        await nextTick()
        expect($('label').parentElement!.classList.contains('is-normal')).toBe(isAligned)
    })
})

describe('Input', () => {
    it.each([
        ['type="password" password-reveal', 'Show password'],
        ['icon="home" icon-clickable aria-icon-label="Home"', 'Home'],
        ['icon-right="home" icon-right-clickable aria-icon-right-label="Home"', 'Home'],
    ])('the focus stays at the icon that a key pressed, with %s', async (attributes, name) => {
        removeClasses()
        mount(`<b-input model-value="Text" ${attributes} />`)
        const icon = $(`[aria-label="${name}"]`)
        icon.focus()
        await press('Enter')
        await settle()
        expect(focused()).toBe(icon)
    })
})

describe('Modal', () => {
    it('keeps the modal around it open, if Escape can not close it', async () => {
        removeClasses()
        let buefy!: ComponentCustomProperties['$buefy']
        const state = mount(
            `{{ use($buefy) }}<b-modal v-model="isOpen"><div id="box">Outer</div></b-modal>`,
            {
                isOpen: true,
                use: (value: typeof buefy) => {
                    buefy = value
                },
            },
        )
        const inner = buefy.modal.open({
            container: '#box',
            content: '<p id="inner">Inner</p>',
            canCancel: false,
        })
        await expect.poll(() => $('#inner')).not.toBeNull()
        await press('Escape')
        await settle()
        expect(state.isOpen).toBe(true)
        inner.close()
        await expect.poll(() => $('#inner')).toBeNull()
        await press('Escape')
        await expect.poll(() => state.isOpen).toBe(false)
    })
})

describe('ThemeSwitcher', () => {
    it('closes its menu with a click on a theme', async () => {
        removeClasses()
        mount('<b-theme-switcher variant="dropdown" />')
        const button = $('button')
        await userEvent.click(button)
        await expect.poll(() => button.getAttribute('aria-expanded')).toBe('true')
        await settle()
        await userEvent.click($('input:checked').closest('label')!)
        await expect.poll(() => button.getAttribute('aria-expanded')).toBe('false')
    })
})

describe('Taginput', () => {
    it.each(['', 'attached'])('the focus goes to the next tag %s', async (attributes) => {
        removeClasses()
        const state = mount(
            `<b-taginput v-model="tags" :maxtags="2" :has-counter="false" ${attributes} />`,
            { tags: ['One', 'Two', 'Three'] },
        )
        const buttons = () => document.querySelectorAll<HTMLElement>('[role="button"]')
        buttons()[0].focus()
        await press('Enter')
        await settle()
        expect(state.tags).toEqual(['Two', 'Three'])
        expect(focused()).toBe(buttons()[0])
    })
})

describe('Navbar', () => {
    it('Escape folds the menu before it closes the modal around it', async () => {
        removeClasses()
        addStyle('nav:not(:has([aria-expanded="true"])) > :last-child { display: none }')
        const state = mount(
            `<b-modal v-model="isOpen"><b-navbar><template #start>
                <b-navbar-item href="#" id="link">Link</b-navbar-item>
            </template></b-navbar></b-modal>`,
            { isOpen: true },
        )
        const burger = $('nav [role="button"]')
        burger.focus()
        await press('Enter')
        await settle()
        expect(burger.getAttribute('aria-expanded')).toBe('true')
        $('#link').focus()
        await press('Escape')
        await settle()
        expect(burger.hasAttribute('aria-expanded')).toBe(false)
        expect(focused()).toBe(burger)
        expect(state.isOpen).toBe(true)
        await press('Escape')
        await expect.poll(() => state.isOpen).toBe(false)
    })
})

describe('Table', () => {
    const columns = ['id', 'name'].map((field) => ({ field, label: field, width: 300 }))

    it('gets a tab stop if it scrolls', async () => {
        removeClasses(['table-wrapper'])
        addStyle('.table-wrapper { overflow: auto } table { width: 600px }')
        mount(
            `<div style="width: 200px"><b-table scrollable :mobile-cards="false" :data="rows" :columns="columns" /></div>`,
            { rows: [{ id: 1, name: 'Anna' }], columns },
        )
        await expect.poll(() => $('.table-wrapper').tabIndex).toBe(0)
    })

    it('puts a sticky column next to sticky checkboxes', async () => {
        removeClasses(['table-wrapper', 'checkbox-cell', 'is-sticky'])
        addStyle('.checkbox-cell { min-width: 90px; padding: 0 }')
        mount(
            `<b-table checkable sticky-checkbox :mobile-cards="false" :data="rows" :columns="columns" />`,
            { rows: [{ id: 1, name: 'Anna' }], columns: [{ ...columns[0], sticky: true }] },
        )
        const width = () => $('.checkbox-cell').getBoundingClientRect().width
        const offset = () => parseFloat($('tbody td:last-child').style.left)
        await expect.poll(() => Math.abs(offset() - width())).toBeLessThan(1)
    })
})
