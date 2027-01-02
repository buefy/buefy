import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'
import { defineComponent, markRaw } from 'vue'

import { BAutocomplete, BDropdown } from '../src'
import { mount } from './mount'
import './short-animations.css'
import { anyPart, part } from '../test-adapters/parts'

/*
 * One press of Escape closes one thing: the menu that was opened last, then the one around it, then
 * the modal (#4709). The B numbers are those of the comparison in #4649.
 */

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
    document.querySelector<T>(selector)!
const press = (key: string) => userEvent.keyboard(`{${key}}`)
const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 60))
    await new Promise(requestAnimationFrame)
}
const escape = async () => {
    await press('Escape')
    await settle()
}
const click = async (target: string | Element) => {
    await userEvent.click(typeof target === 'string' ? $(target) : target)
    await settle()
}
const isVisible = (element: Element | null) => !!element?.checkVisibility()
/** How many menus the user sees. */
const menus = () =>
    [...document.querySelectorAll(anyPart('dropdown.menu', 'autocomplete.menu'))].filter(
        (menu) => isVisible(menu) && !menu.closest(part('dropdown', 'inline')),
    ).length
const focused = () => document.activeElement

const data = <T extends object>(rest = {} as T) => ({
    open: true,
    items: ['Vue', 'Vite'],
    tags: [] as string[],
    ...rest,
})

const inModal = (content: string, attributes = '') =>
    `<b-modal v-model="open" ${attributes}><div class="box" style="min-height: 500px">
        ${content}<input class="other"></div></b-modal>`

const dropdown = (attributes = '', content = '') => `
    <b-dropdown :mobile-modal="false" ${attributes}>
        <template #trigger><button class="trigger">Open</button></template>
        ${content || '<b-dropdown-item class="item">Item</b-dropdown-item>'}
    </b-dropdown>`

// how to open it, and what has the focus then
const components: [name: string, tag: string, trigger: string][] = [
    ['dropdown', 'b-dropdown', '.trigger'],
    ['datepicker', 'b-datepicker', '.datepicker input'],
    ['timepicker', 'b-timepicker', '.timepicker input'],
    ['clockpicker', 'b-clockpicker', '.b-clockpicker input'],
    ['datetimepicker', 'b-datetimepicker', '.datepicker input'],
    ['colorpicker', 'b-colorpicker', '.colorpicker button'],
    ['autocomplete', 'b-autocomplete', `${part('autocomplete')} input`],
    ['taginput', 'b-taginput', '.taginput input'],
]
const cases = components.flatMap(([name, tag, trigger]) =>
    ['', 'append-to-body'].map((append) => {
        const attributes = {
            'b-autocomplete': ':data="items" open-on-focus',
            'b-taginput': 'v-model="tags" autocomplete :data="items" open-on-focus',
        }[tag]
        const template =
            tag === 'b-dropdown' ? dropdown(append) : `<${tag} ${attributes ?? ''} ${append} />`
        return { name, append, template, trigger }
    }),
)

it.each(['', 'append-to-body'])(
    'Escape closes the tooltip before its modal (%s)',
    async (append) => {
        const state = mount(
            inModal(
                `<b-tooltip label="Help" ${append}><button id="tip">Hover</button></b-tooltip>`,
            ),
            data(),
        )
        await settle()
        await userEvent.hover($('#tip'))
        const visible = () => isVisible($('.tooltip-content'))
        await expect.poll(visible).toBe(true)
        await userEvent.hover($('.tooltip-content'))
        await new Promise((resolve) => setTimeout(resolve, 200))
        expect(visible()).toBe(true)
        await escape()
        await expect.poll(visible).toBe(false)
        expect(state.open).toBe(true)
        await escape()
        expect(state.open).toBe(false)
    },
)

it('lets Escape reach the modal after an appended tooltip scrolls out of view', async () => {
    const state = mount(
        inModal(`
            <div id="scroll" style="height: 100px; overflow: auto">
                <b-tooltip label="Help" append-to-body :auto-close="['escape']">
                    <button id="tip">Hover</button>
                </b-tooltip>
                <div style="height: 400px"></div>
            </div>`),
        data(),
    )
    await settle()
    await userEvent.hover($('#tip'))
    const visible = () => isVisible($('.tooltip-content'))
    await expect.poll(visible).toBe(true)
    $('#scroll').scrollTop = 350
    await expect.poll(visible).toBe(false)
    await escape()
    expect(state.open).toBe(false)
})

it('lets a button in the content receive a click when the trigger blurs', async () => {
    const state = mount(
        `<b-tooltip :triggers="['click']">
            <template #content><button id="action" @click="clicked = true">Action</button></template>
            <button id="tip">Click</button>
        </b-tooltip>`,
        data({ clicked: false }),
    )
    await settle()
    await click('#tip')
    await expect.poll(() => isVisible($('#action'))).toBe(true)
    await userEvent.hover($('#action'))
    $('#tip').focus()
    $('#action').focus()
    await settle()
    expect(isVisible($('#action'))).toBe(true)
    await click('#action')
    expect(state.clicked).toBe(true)
})

describe.each(cases)('$name $append', ({ name, template, trigger }) => {
    it('closes before the modal around it (B10)', async () => {
        const state = mount(inModal(template), data())
        await settle()
        await click(trigger)
        await expect.poll(menus).toBe(1)
        await escape()
        await expect.poll(menus).toBe(0)
        expect(state.open).toBe(true)
        await escape()
        expect(state.open).toBe(false)
    })

    it('returns the focus from the menu (B9, B13)', async () => {
        // the others have something to focus of their own
        const slots = {
            autocomplete: '<template #header>Header</template>',
            taginput: '<template #header>Header</template>',
            clockpicker: '<button>Now</button>',
        }[name]
        mount(slots ? template.replace(' />', `>${slots}</b-${name}>`) : template, data())
        await click(trigger)
        const menu = [
            ...document.querySelectorAll(anyPart('dropdown.menu', 'autocomplete.menu')),
        ].find(isVisible)!
        // `<a>` without `href`, but with a `tabindex`
        const target = menu.querySelector<HTMLElement>(
            'a[tabindex="0"], [role="button"][tabindex="0"], select, input, button, a',
        )!
        target.focus()
        expect(menu.contains(focused())).toBe(true)
        await expect.poll(menus).toBe(1)
        await escape()
        await expect.poll(menus).toBe(0)
        expect(focused()).toBe($(trigger))
    })

    it('leaves the focus elsewhere alone', async () => {
        mount(`${template}<input class="other">`, data())
        await click(trigger)
        $('.other').focus()
        await settle()
        await expect.poll(menus).toBe(1)
        await escape()
        await expect.poll(menus).toBe(0)
        expect(focused()).toBe($('.other'))
    })

    it('closes nothing when Escape ends an IME composition', async () => {
        const state = mount(inModal(template), data())
        await settle()
        await click(trigger)
        const target = $(trigger)
        const send = (type: string, isComposing: boolean) =>
            target.dispatchEvent(
                new KeyboardEvent(type, { key: 'Escape', isComposing, bubbles: true }),
            )
        send('keydown', true)
        send('keyup', false)
        await settle()
        await expect.poll(menus).toBe(1)
        expect(state.open).toBe(true)
        await escape()
        await expect.poll(menus).toBe(0)
        expect(state.open).toBe(true)
    })
})

it.each([
    ['datepicker', '<b-datepicker open-on-focus />', '.datepicker input', 'select'],
    ['timepicker', '<b-timepicker open-on-focus />', '.timepicker input', 'select'],
    ['colorpicker', '<b-colorpicker open-on-focus />', '.colorpicker button', 'input'],
    ['dropdown', dropdown(`:triggers="['focus']"`), '.trigger', '.item'],
    ['dropdown', dropdown(`:triggers="['focus', 'click']"`), '.trigger', '.item'],
])(
    'stays closed when a %s that opens on focus gets it back',
    async (_n, template, trigger, item) => {
        mount(template, {})
        $(trigger).focus()
        await settle()
        await expect.poll(menus).toBe(1)
        $(`${anyPart('dropdown.menu', 'autocomplete.menu')} ${item}`).focus()
        await escape()
        await expect.poll(menus).toBe(0)
        expect(focused()).toBe($(trigger))
    },
)

it('closes nested menus one by one, from the last one', async () => {
    const inner = `<b-dropdown-item custom>
        <b-autocomplete :data="items" open-on-focus append-to-body />
        <b-dropdown append-to-body :mobile-modal="false">
            <template #trigger><button class="inner">Inner</button></template>
            <b-dropdown-item class="inner-item">Item</b-dropdown-item>
        </b-dropdown></b-dropdown-item>`
    const state = mount(inModal(dropdown('', inner)), data())
    await settle()
    await click('.trigger')
    await click(`${part('autocomplete')} input`)
    await expect.poll(menus).toBe(2)
    await escape()
    await expect.poll(menus).toBe(1)
    expect(focused()).toBe($(`${part('autocomplete')} input`))
    $('.inner').focus()
    await press('Enter')
    await settle()
    await expect.poll(menus).toBe(2)
    $('.inner-item').focus()
    await escape()
    await expect.poll(menus).toBe(1)
    expect(focused()).toBe($('.inner'))
    await escape()
    await expect.poll(menus).toBe(0)
    expect(focused()).toBe($('.trigger'))
    expect(state.open).toBe(true)
    await escape()
    expect(state.open).toBe(false)
})

it('closes only the last of two open menus', async () => {
    const other = dropdown('class="second" :can-close="[\'escape\']"').replace('"trigger"', '"two"')
    mount(dropdown(`:can-close="['escape']"`) + other, {})
    await click('.trigger')
    await click('.two')
    await expect.poll(menus).toBe(2)
    await escape()
    await expect
        .poll(() => isVisible($(`.second ${anyPart('dropdown.menu', 'autocomplete.menu')}`)), {
            timeout: 1000,
        })
        .toBe(false)
    await expect.poll(menus).toBe(1)
    await escape()
    await expect.poll(menus).toBe(0)
})

it('counts a held key as one press', async () => {
    const state = mount(
        inModal(cases.find(({ name }) => name === 'autocomplete')!.template),
        data(),
    )
    await settle()
    await click(`${part('autocomplete')} input`)
    // the second one is a repeated keydown
    await userEvent.keyboard('{Escape>3/}')
    await settle()
    await expect.poll(menus).toBe(0)
    expect(state.open).toBe(true)
})

describe('leaves Escape to the modal', () => {
    it.each([
        ['an autocomplete without suggestions', '<b-autocomplete :data="[]" open-on-focus />'],
        ['an inline dropdown', dropdown('inline')],
        ['an inline datepicker', '<b-datepicker inline />'],
        ['an inline timepicker', '<b-timepicker inline />'],
        ['a closed dropdown', dropdown()],
    ])('%s', async (_name, template) => {
        const state = mount(inModal(template), data())
        await settle()
        await click('.box input')
        await escape()
        expect(state.open).toBe(false)
    })

    it.each([
        ['', false],
        ['', []],
        ['', ['outside']],
        ['append-to-body', ['outside']],
        [':mobile-modal="true"', false],
    ])('a dropdown %s with can-close %j', async (attributes, canClose) => {
        const state = mount(
            inModal(
                dropdown(':can-close="canClose"').replace(
                    ':mobile-modal="false"',
                    attributes || ':mobile-modal="false"',
                ),
            ),
            data({ canClose }),
        )
        await settle()
        await click('.trigger')
        await expect.poll(menus).toBe(1)
        await escape()
        expect(state.open).toBe(false)
    })

    it('a menu that is not visible', async () => {
        const state = mount(
            `<div v-show="shown">${dropdown()}</div>${inModal('')}`,
            data({ open: false, shown: true }),
        )
        await click('.trigger')
        state.open = true
        await settle()
        // opened below the modal, so it would come second anyway
        await escape()
        expect(state.open).toBe(false)
        await expect.poll(menus).toBe(1)
    })
})

it('closes the menu, but not a modal that can not be canceled', async () => {
    const state = mount(inModal(dropdown(), ':can-cancel="false"'), data())
    await settle()
    await click('.trigger')
    await escape()
    await expect.poll(menus).toBe(0)
    await escape()
    expect(state.open).toBe(true)
})

it('closes a dropdown that opened with the pointer, and then the modal', async () => {
    const state = mount(inModal(dropdown(`:triggers="['hover']"`)), data())
    await settle()
    await userEvent.hover($('.trigger'))
    await settle()
    await expect.poll(menus).toBe(1)
    await escape()
    await expect.poll(menus).toBe(0)
    expect(state.open).toBe(true)
    await escape()
    expect(state.open).toBe(false)
})

it('closes a menu that covers a phone', async () => {
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(400, 700)
    const state = mount(inModal(dropdown().replace(':mobile-modal="false"', '')), data())
    await settle()
    await click('.trigger')
    expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(true)
    await escape()
    await expect.poll(menus).toBe(0)
    expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(false)
    expect(state.open).toBe(true)
})

it('returns the focus if Escape also removed the field that had it', async () => {
    const state = mount(
        dropdown(
            '',
            '<b-dropdown-item custom><input v-if="editing" class="edit" @keydown.esc="editing = false"></b-dropdown-item>',
        ),
        { editing: true },
    )
    await click('.trigger')
    $('.edit').focus()
    await escape()
    expect(state.editing).toBe(false)
    await expect.poll(menus).toBe(0)
    expect(focused()).toBe($('.trigger'))
})

describe('with listeners of the app', () => {
    it.each(['keydown', 'keyup'])('ignores preventDefault() on %s', async (type) => {
        const state = mount(`<div @${type}.esc.prevent>${dropdown()}</div>`, data())
        await click('.trigger')
        await escape()
        await expect.poll(menus).toBe(0)
        expect(state.open).toBe(true)
    })

    it('closes nothing if the app stops the keyup', async () => {
        const state = mount(inModal(`<div @keyup.esc.stop>${dropdown()}</div>`), data())
        await settle()
        await click('.trigger')
        await escape()
        await expect.poll(menus).toBe(1)
        expect(state.open).toBe(true)
        $('.other').focus()
        await escape()
        await expect.poll(menus).toBe(0)
        expect(state.open).toBe(true)
    })

    it('closes only the list if the app stops either event', async () => {
        const state = mount(
            inModal('<div @keydown.esc.stop><b-autocomplete :data="items" open-on-focus /></div>'),
            data(),
        )
        await settle()
        await click(`${part('autocomplete')} input`)
        await escape()
        await expect.poll(menus).toBe(0)
        expect(state.open).toBe(true)
        await escape()
        expect(state.open).toBe(false)
    })
})

describe('components that override a method', () => {
    it('keyPress() that closes without asking', async () => {
        const extended = defineComponent({
            extends: BDropdown,
            methods: {
                keyPress({ key }: { key?: string }) {
                    if (key === 'Escape') this.isActive = false
                },
            },
        })
        // created before the modal, so it gets the key first
        const state = mount(
            `<component :is="extended" append-to-body :can-close="['escape']">
                <template #trigger><button class="trigger">Open</button></template>
                <b-dropdown-item>Item</b-dropdown-item>
            </component>${inModal('')}`,
            data({ open: false, extended: markRaw(extended) }),
        )
        state.open = true
        await settle()
        $('.trigger').click()
        await settle()
        await expect.poll(menus).toBe(1)
        await escape()
        await expect.poll(menus).toBe(0)
        expect(state.open).toBe(true)
    })

    it('keydown() that ignores Escape', async () => {
        const extended = defineComponent({
            extends: BAutocomplete,
            methods: { keydown() {} },
        })
        const state = mount(
            inModal('<component :is="extended" :data="items" open-on-focus />'),
            data({ extended: markRaw(extended) }),
        )
        await settle()
        await click(`${part('autocomplete')} input`)
        await escape()
        expect(state.open).toBe(false)
    })
})

it.each([
    ['dropdown', dropdown(), '.trigger'],
    [
        'autocomplete',
        '<b-autocomplete :data="items" open-on-focus />',
        `${part('autocomplete')} input`,
    ],
])('forgets a %s that is removed or hidden while open', async (_name, template, trigger) => {
    for (const wrap of [
        (content: string) => `<div v-if="shown">${content}</div>`,
        () => `<keep-alive><component :is="shown ? page : 'p'" /></keep-alive>`,
    ]) {
        const state = mount(
            `<b-modal v-model="open" /> ${wrap(template)}`,
            data({ open: false, shown: true, page: markRaw({ template, data: () => data() }) }),
        )
        await click(trigger)
        await expect.poll(menus).toBe(1)
        state.open = true
        state.shown = false
        await settle()
        await escape()
        expect(state.open).toBe(false)
    }
})

it('closes the open list of another autocomplete first', async () => {
    const state = mount(
        inModal(`<b-autocomplete class="b" :data="items" open-on-focus>
                <template #header><button class="hb">Header</button></template>
            </b-autocomplete>
            <b-autocomplete class="a" :data="items" />`),
        data(),
    )
    await settle()
    await click('.b input')
    await click('.hb')
    const input = document.querySelectorAll(`${part('autocomplete')} input`)[1]
    for (let tabs = 0; tabs < 9 && focused() !== input; tabs++) await userEvent.tab()
    expect(focused()).toBe(input)
    await expect.poll(menus).toBe(1)
    await escape()
    await expect.poll(menus).toBe(0)
    expect(state.open).toBe(true)
    expect(focused()).toBe(input)
    await escape()
    expect(state.open).toBe(false)
})

it('does not open a list after Escape when the suggestions load', async () => {
    const state = mount(
        '<b-autocomplete :data="items" open-on-focus />',
        data({ items: [] as string[] }),
    )
    await click(`${part('autocomplete')} input`)
    await escape()
    state.items = ['Vue']
    await settle()
    expect(menus()).toBe(0)
})

it('does not open again with the focus if the pointer opened it', async () => {
    mount(dropdown(`:triggers="['hover', 'focus']"`), {})
    await userEvent.hover($('.trigger'))
    await expect.poll(menus).toBe(1)
    $('.item').focus()
    await escape()
    await expect.poll(menus).toBe(0)
    expect(focused()).toBe($('.trigger'))
})

describe.each([`['contextmenu']`, `['contextmenu', 'click']`])('a context menu, %s', (triggers) => {
    const mountArea = () =>
        mount(
            `<b-dropdown :triggers="${triggers}" append-to-body :mobile-modal="false">
                <template #trigger>
                    <a href="#top" class="top">Top</a>
                    <div style="height: 3000px"></div>
                    <button class="origin">Origin</button><p class="text">Text</p>
                </template>
                <b-dropdown-item custom><input class="field"></b-dropdown-item>
            </b-dropdown><input class="outside">`,
            {},
        )
    /** Opens the menu, moves the focus into it, and presses Escape. */
    const openAndClose = async (selector: string) => {
        $('.text').scrollIntoView({ block: 'center' })
        await userEvent.click($(selector), { button: 'right' })
        await expect.poll(menus).toBe(1)
        const { scrollY } = window
        expect(scrollY).toBeGreaterThan(1000)
        $('.field').focus({ preventScroll: true })
        await escape()
        await expect.poll(menus).toBe(0)
        expect(window.scrollY).toBe(scrollY)
    }

    it('returns the focus to what had it before', async () => {
        mountArea()
        $('.origin').focus()
        // a real right click can move the focus, so the keyboard opens this one
        $('.text').scrollIntoView({ block: 'center' })
        $('.origin').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
        await expect.poll(menus).toBe(1)
        $('.field').focus({ preventScroll: true })
        const { scrollY } = window
        await escape()
        await expect.poll(menus).toBe(0)
        expect(focused()).toBe($('.origin'))
        expect(window.scrollY).toBe(scrollY)
    })

    it('does not scroll to the start of its area', async () => {
        mountArea()
        await openAndClose('.text')
        expect(focused()).not.toBe($('.top'))
    })

    it('does not move the focus if what had it is gone', async () => {
        mountArea()
        $('.origin').focus()
        $('.origin').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
        await expect.poll(menus).toBe(1)
        $('.field').focus({ preventScroll: true })
        $('.origin').remove()
        await escape()
        await expect.poll(menus).toBe(0)
        // Firefox and WebKit take the focus from a hidden field a bit later
        await expect.poll(focused).toBe(document.body)
    })
})

it('gives the focus to the trigger if a click opened a menu that is also a context menu', async () => {
    mount(dropdown(`:triggers="['contextmenu', 'click']"`), {})
    await userEvent.click($('.trigger'), { button: 'right' })
    await expect.poll(menus).toBe(1)
    await escape()
    await expect.poll(menus).toBe(0)
    await click('.trigger')
    $('.item').focus()
    $('.trigger').blur()
    await escape()
    await expect.poll(menus).toBe(0)
    expect(focused()).toBe($('.trigger'))
})
