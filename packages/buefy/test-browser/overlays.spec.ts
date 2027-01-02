import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import { anyPart, part, stateClass } from '../test-adapters/parts'

it('keeps the focus in an open modal, and closes it with Escape', async () => {
    const state = mount(
        `<button>Outside</button>
        <b-modal v-model="state.open" has-modal-card>
            <div class="modal-card"><input aria-label="Name"><button>Save</button></div>
        </b-modal>`,
        { open: true },
    )
    const name = page.getByRole('textbox', { name: 'Name' })
    const save = page.getByRole('button', { name: 'Save' })
    await name.click()
    await expect.element(name).toHaveFocus()
    await userEvent.tab()
    await expect.element(save).toHaveFocus()
    // more often than there are elements in the modal
    for (let i = 0; i < 4; i++) {
        await userEvent.tab()
        expect(document.activeElement!.closest(part('modal'))).not.toBeNull()
    }
    await userEvent.keyboard('{Escape}')
    await expect.element(name).not.toBeInTheDocument()
    expect(state.open).toBe(false)
})

it('stops the page behind a modal from scrolling, until it closes', async () => {
    const state = mount(
        `<div style="height: 3000px"></div><b-modal v-model="state.open">Text</b-modal>`,
        { open: false },
    )
    const overflow = () => getComputedStyle(document.documentElement).overflowY
    expect(overflow()).not.toBe('hidden')
    state.open = true
    await expect.poll(overflow).toBe('hidden')
    await userEvent.keyboard('{Escape}')
    await expect.poll(overflow).not.toBe('hidden')
})

it('opens a dropdown with a click, and closes it with a click outside', async () => {
    const state = mount(
        `<b-dropdown v-model="state.value">
            <template #trigger><button class="button">Menu</button></template>
            <b-dropdown-item value="a">First</b-dropdown-item>
            <b-dropdown-item value="b">Second</b-dropdown-item>
        </b-dropdown>
        <p style="margin-top: 200px">Outside</p>`,
        { value: '' },
    )
    const second = page.getByText('Second')
    // with `render-on-open`, the items aren't there yet
    expect(
        getComputedStyle(document.querySelector(anyPart('dropdown.menu', 'autocomplete.menu'))!)
            .display,
    ).toBe('none')
    await page.getByText('Menu').click()
    await expect.element(second).toBeVisible()
    await page.getByText('Outside').click()
    await expect.element(second).not.toBeVisible()
    await page.getByText('Menu').click()
    await second.click()
    expect(state.value).toBe('b')
    await expect.element(second).not.toBeVisible()
})

it('shows a toast on top of the page, and removes it', async () => {
    const state = mount(`<b-button @click="$buefy.toast.open(state)">Save</b-button>`, {
        message: 'Saved',
        // long enough for a slow machine to see it
        duration: 2000,
    })
    await page.getByText('Save', { exact: true }).click()
    const toast = page.getByText(state.message)
    await expect.element(toast).toBeVisible()
    const { x, y } = toast.element().getBoundingClientRect()
    expect(document.elementFromPoint(x + 2, y + 2)).toBe(toast.element())
    await expect.element(toast).not.toBeInTheDocument()
})

it.each([
    `<b-dropdown append-to-body>
        <template #trigger><button class="button">Open</button></template>
        <b-dropdown-item>Item</b-dropdown-item>
    </b-dropdown>`,
    '<b-datepicker append-to-body placeholder="Open" />',
    '<b-timepicker append-to-body placeholder="Open" />',
    '<b-clockpicker append-to-body placeholder="Open" />',
    '<b-datetimepicker append-to-body placeholder="Open" />',
    '<b-autocomplete append-to-body open-on-focus :data="[\'Item\']" placeholder="Open" />',
    '<b-tooltip append-to-body label="Item"><button>Open</button></b-tooltip>',
])('does not block the top of the page with %s', async (template) => {
    mount(`<div style="padding: 100px 0 500px">${template}</div>`)
    // the element for the body is created when the component is mounted
    const strips = [...document.body.children].filter(
        (el) => (el as HTMLElement).style.position === 'absolute',
    )
    expect(strips).toHaveLength(1)
    for (const y of [1, 10, 20]) {
        const hit = document.elementFromPoint(window.innerWidth / 2, y)
        expect(strips[0].contains(hit)).toBe(false)
    }
})

it('opens a dropdown in the body below its trigger', async () => {
    mount(
        `<div style="padding-top: 100px">
            <b-dropdown append-to-body>
                <template #trigger><button class="button">Menu</button></template>
                <b-dropdown-item>Item</b-dropdown-item>
            </b-dropdown>
        </div>`,
    )
    const trigger = page.getByText('Menu')
    await trigger.click()
    const item = page.getByText('Item')
    await expect.element(item).toBeVisible()
    const { bottom } = trigger.element().getBoundingClientRect()
    const menu = item.element().closest(anyPart('dropdown.menu', 'autocomplete.menu'))!
    expect(menu.getBoundingClientRect().top).toBeCloseTo(bottom, 0)
    await item.click()
    await expect.element(item).not.toBeVisible()
})

it.each([
    'control',
    'control is-loading',
    'box',
    'navbar',
    'navbar-item',
    'section',
    'has-text-centered',
    'buttons is-right',
    'level',
    'p-4 mt-5',
    'is-relative',
    'is-clipped',
])('copies the classes of the parent without their layout: %s', async (classes) => {
    mount(
        `<div style="padding: 200px 100px 500px">
            <div class="${classes}">
                <b-dropdown append-to-body append-to-body-copy-parent :mobile-modal="false">
                    <template #trigger><button class="button">Menu</button></template>
                    <b-dropdown-item>Item</b-dropdown-item>
                </b-dropdown>
            </div>
        </div>`,
    )
    const item = page.getByText('Item')
    // with `render-on-open`, the item isn't there yet
    const menu = document.querySelector(
        `body > div > ${part('dropdown')} > ${anyPart('dropdown.menu', 'autocomplete.menu')}`,
    )!
    const root = menu.parentElement!.parentElement!
    expect(root.className).toBe(classes)
    expect(root.getBoundingClientRect().height).toBe(0)
    // the spinner of is-loading was in this corner
    for (let x = 1; x < 40; x += 3) {
        for (let y = 1; y < 40; y += 3) {
            const hit = document.elementFromPoint(window.innerWidth - x, y)
            expect(root.contains(hit)).toBe(false)
        }
    }

    const trigger = page.getByText('Menu')
    await trigger.click()
    await expect.element(item).toBeVisible()
    const expected = trigger.element().parentElement!.getBoundingClientRect()
    const { left, top } = menu.getBoundingClientRect()
    expect(left).toBeCloseTo(expected.left, 0)
    expect(top).toBeCloseTo(expected.bottom, 0)
    await item.click()
    await expect.element(item).not.toBeVisible()
})

it('shows an inline dropdown in its place with append-to-body', async () => {
    const state = mount(
        `<div id="place">
            <b-dropdown append-to-body :inline="inline">
                <template #trigger><button class="button">Menu</button></template>
                <b-dropdown-item>Item</b-dropdown-item>
            </b-dropdown>
        </div>`,
        { inline: true },
    )
    const item = page.getByText('Item')
    const menu = () => item.element().closest(anyPart('dropdown.menu', 'autocomplete.menu'))!
    const isInPlace = () => menu().closest('#place') != null
    for (let i = 0; i < 2; i++) {
        await expect.element(item).toBeVisible()
        expect(isInPlace()).toBe(true)

        state.inline = false
        await expect.element(item).not.toBeVisible()
        await page.getByText('Menu').click()
        await expect.element(item).toBeVisible()
        expect(isInPlace()).toBe(false)
        await page.getByText('Menu').click()
        // it starts to close, and is still visible
        await expect.poll(() => menu().getAttribute('aria-hidden')).toBe('true')

        state.inline = true
    }
})

it.each(['', 'append-to-body'])(
    'closes an open dropdown that becomes inline %s',
    async (attributes) => {
        const state = mount(
            `<b-dropdown ${attributes} :inline="inline">
                <template #trigger><button class="button">Menu</button></template>
                <b-dropdown-item>Item</b-dropdown-item>
            </b-dropdown>`,
            { inline: false },
        )
        const item = page.getByText('Item')
        await page.getByText('Menu').click()
        await expect.element(item).toBeVisible()

        state.inline = true
        await expect.element(page.getByText('Menu')).not.toBeInTheDocument()
        await expect.element(item).toBeVisible()
        expect(document.documentElement.classList).not.toContain('is-clipped-touch')

        state.inline = false
        await expect.element(item).not.toBeVisible()
    },
)

it('hides a dropdown that becomes inline and back while it closes', async () => {
    const state = mount(
        `<b-dropdown append-to-body :inline="inline">
            <template #trigger><button class="button">Menu</button></template>
            <b-dropdown-item>Item</b-dropdown-item>
        </b-dropdown>`,
        { inline: false },
    )
    const item = page.getByText('Item')
    // Vue can lose the last change of `v-show` if a transition starts more than twice in a frame
    const opened = async () => {
        await expect.element(item).toBeVisible()
        await expect.poll(() => document.querySelector('[class*="-enter-active"]')).toBeNull()
    }
    // before the transition starts, in it, and close to its end
    for (const delay of [0, 50, 280]) {
        await page.getByText('Menu').click()
        await opened()
        document.querySelector<HTMLElement>(part('dropdown.trigger'))!.click()
        await new Promise((resolve) => setTimeout(resolve, delay))
        state.inline = true
        await new Promise((resolve) => setTimeout(resolve, delay))
        await opened()
        state.inline = false
        await expect.element(item).not.toBeVisible()
    }
})

it('removes all old classes from a tooltip in the body', async () => {
    const state = mount(
        `<b-tooltip append-to-body always label="Hint" :type="type" :size="size" multilined>
            <button>Save</button>
        </b-tooltip>`,
        { type: 'is-dark', size: 'is-small' },
    )
    const has = (...states: Parameters<typeof stateClass<'tooltip'>>[1][]) =>
        page
            .getByText('Hint')
            .element()
            .parentElement!.matches(part('tooltip', ...states))
    expect(has('type:dark', 'size:small')).toBe(true)
    state.type = 'is-danger'
    state.size = 'is-large'
    await userEvent.hover(page.getByText('Save'))
    await expect.poll(() => has('type:danger', 'size:large')).toBe(true)
    expect(has('type:dark')).toBe(false)
    expect(has('size:small')).toBe(false)
})

it('updates the classes of an autocomplete in the body', async () => {
    const state = mount(
        `<b-autocomplete placeholder="Find" append-to-body open-on-focus :data="['Item']" :expanded="expanded" />`,
        { expanded: true },
    )
    await page.getByPlaceholder('Find').click()
    const isExpanded = () =>
        page
            .getByText('Item')
            .element()
            .closest(part('autocomplete'))!
            .matches(part('autocomplete', 'expanded'))
    await expect.poll(isExpanded).toBe(true)
    state.expanded = false
    await userEvent.keyboard('{Escape}{ArrowDown}')
    await expect.poll(isExpanded).toBe(false)
})

it('removes all old classes from an autocomplete in the body', async () => {
    const state = mount(
        `<b-autocomplete placeholder="Find" append-to-body open-on-focus :data="['Item']" :expanded="expanded" />`,
        { expanded: true },
    )
    await page.getByPlaceholder('Find').click()
    const classes = () => page.getByText('Item').element().closest(part('autocomplete'))!.className
    await expect.poll(classes).toBe('autocomplete control is-expanded')
    state.expanded = false
    await userEvent.keyboard('{Escape}')
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(classes).toBe('autocomplete control')
})

it.each([
    ['inline', { inline: true, body: true }, { inline: false }],
    ['append-to-body', { inline: false, body: false }, { body: true }],
])(
    'leaves nothing in the body when %s changes while a dropdown is rendered',
    async (_, before, after) => {
        const state = mount(
            `<div v-if="show">
                <b-dropdown :inline="inline" :append-to-body="body">
                    <b-dropdown-item>Item</b-dropdown-item>
                </b-dropdown>
                <i @vue:before-mount="change()" />
            </div>`,
            { show: false, ...before, change: () => Object.assign(state, after) },
        )
        const count = document.body.childElementCount
        state.show = true
        await expect.poll(() => document.body.childElementCount).toBe(count + 1)
        state.show = false
        await expect.poll(() => document.body.childElementCount).toBe(count)
    },
)
