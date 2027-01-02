import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

import { mount } from './mount'
import './short-animations.css'
import { anyPart, part } from '../test-adapters/parts'

/* The app can close an overlay while a menu in it is open, which nothing else would close then. */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))
const isShown = (selector: string) => !!$(selector)?.checkVisibility()

const overlays: [name: string, wrap: (content: string) => string][] = [
    ['sidebar', (content) => `<b-sidebar v-model="open">${content}</b-sidebar>`],
    [
        'sidebar in the page',
        (content) => `<b-sidebar v-model="open" position="static">${content}</b-sidebar>`,
    ],
    [
        'kept modal',
        (content) =>
            `<b-modal v-model="open" :destroy-on-hide="false"><div class="card">${content}</div></b-modal>`,
    ],
    [
        'modal in a sidebar',
        (content) =>
            `<b-sidebar v-model="open"><b-modal :model-value="true">${content}</b-modal></b-sidebar>`,
    ],
]

const items = `:data="['a', 'b']" open-on-focus @active="changes.push($event)"`
const picker = `@active-change="changes.push($event)"`
const dropdown = (attributes: string) => (append: string) =>
    `<b-dropdown ${attributes} ${append} ${picker}><template #trigger><button>Trigger</button></template>
        <b-dropdown-item>Item</b-dropdown-item></b-dropdown>`
const menus: [name: string, template: (append: string) => string, menu: string][] = [
    ['dropdown', dropdown(''), anyPart('dropdown.content', 'autocomplete.content')],
    [
        'datepicker',
        (append) => `<b-datepicker ${append} ${picker} />`,
        anyPart('dropdown.content', 'autocomplete.content'),
    ],
    [
        'autocomplete',
        (append) => `<b-autocomplete ${append} ${items} />`,
        anyPart('dropdown.content', 'autocomplete.content'),
    ],
    [
        'taginput',
        (append) => `<b-taginput autocomplete ${append} ${items.replace(/ @.*/, '')} />`,
        anyPart('dropdown.content', 'autocomplete.content'),
    ],
    [
        'tooltip',
        (append) =>
            `<b-tooltip label="Text" :triggers="['click']" :auto-close="['escape']" ${append}
                @open="changes.push(true)" @close="changes.push(false)"><button>T</button></b-tooltip>`,
        part('tooltip.content'),
    ],
]
/** The app keeps these open: nothing that the user does closes them. */
const persistent: typeof menus = [
    [
        'dropdown',
        dropdown(':can-close="false"'),
        anyPart('dropdown.content', 'autocomplete.content'),
    ],
    [
        'dropdown without a way to close',
        dropdown(':can-close="[]"'),
        anyPart('dropdown.content', 'autocomplete.content'),
    ],
    [
        'tooltip',
        (append) =>
            `<b-tooltip label="Text" :triggers="['click']" :auto-close="false" ${append}
                @open="changes.push(true)" @close="changes.push(false)"><button>T</button></b-tooltip>`,
        part('tooltip.content'),
    ],
]

describe.each(overlays)('in a %s', (_overlay, wrap) => {
    it.each(
        menus.flatMap((menu) => ['', 'append-to-body'].map((append) => [...menu, append] as const)),
    )('a %s closes with it', async (name, template, menu, append) => {
        const state = mount(`<p>Page</p>${wrap(`<div class="inside">${template(append)}</div>`)}`, {
            open: true,
            changes: [] as boolean[],
        })
        await settle()
        await userEvent.click($('.inside :is(button, input)'))
        await expect.poll(() => isShown(menu)).toBe(true)

        state.open = false
        await expect.poll(() => isShown(menu)).toBe(false)
        await settle()
        // a taginput has no event for it
        expect(state.changes).toEqual(name === 'taginput' ? [] : [true, false])

        state.open = true
        await expect.poll(() => isShown('.inside')).toBe(true)
        await settle()
        expect(isShown(menu)).toBe(false)
    })

    it.each(
        persistent.flatMap((menu) =>
            ['', 'append-to-body'].map((append) => [...menu, append] as const),
        ),
    )('a %s that stays open is hidden with it', async (_name, template, menu, append) => {
        const state = mount(wrap(`<div class="inside">${template(append)}</div>`), {
            open: true,
            changes: [] as boolean[],
        })
        await settle()
        await userEvent.click($('.inside button'))
        await expect.poll(() => isShown(menu)).toBe(true)

        state.open = false
        await expect.poll(() => isShown(menu)).toBe(false)
        state.open = true
        await expect.poll(() => isShown('.inside')).toBe(true)
        await settle()
        // one in the body had to close, or it would have stayed on the page
        const staysOpen = !append
        expect(isShown(menu)).toBe(staysOpen)
        expect(state.changes).toEqual(staysOpen ? [true] : [true, false])
    })
})

it('leaves menus alone that are inline, or not in the overlay', async () => {
    const state = mount(
        `<div class="outside" style="padding-left: 600px">${dropdown('')('')}</div>
        <b-sidebar v-model="open" :can-cancel="false"><div class="inside">${dropdown('inline')('')}</div></b-sidebar>`,
        { open: true, changes: [] as boolean[] },
    )
    await userEvent.click($('.outside button'))
    await expect
        .poll(() => isShown(`.outside ${anyPart('dropdown.content', 'autocomplete.content')}`))
        .toBe(true)
    state.open = false
    await expect.poll(() => isShown('.inside')).toBe(false)
    expect(isShown(`.outside ${anyPart('dropdown.content', 'autocomplete.content')}`)).toBe(true)
    state.open = true
    await expect
        .poll(() => isShown(`.inside ${anyPart('dropdown.content', 'autocomplete.content')}`))
        .toBe(true)
    expect(state.changes).toEqual([true])
})
