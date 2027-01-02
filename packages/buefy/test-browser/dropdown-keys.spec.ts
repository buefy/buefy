import axe from 'axe-core'
import { page, server, userEvent } from 'vitest/browser'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import './no-animations.css'
import { part } from '../test-adapters/parts'

/* What jsdom lacks: scrolling, menus in the body, and the keys of the browser itself. */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const isOpen = () => $(part('dropdown.menu')).checkVisibility()
const focused = () => document.activeElement?.textContent?.trim()
const press = (key: string) => userEvent.keyboard(key === 'Space' ? '[Space]' : `{${key}}`)
/** Longer than it takes to open or to scroll. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))

/** Makes the page higher than the window, so that the arrow keys would scroll it. */
const makePageScroll = () => {
    const filler = document.createElement('div')
    filler.style.height = '5000px'
    document.body.append(filler)
    onTestFinished(() => {
        filler.remove()
        window.scrollTo(0, 0)
    })
}

const items = (count: number) =>
    Array.from(
        { length: count },
        (_, i) => `<b-dropdown-item value="${i + 1}">Item ${i + 1}</b-dropdown-item>`,
    ).join('')

const mountMenu = (attributes = '', content = items(3)) =>
    mount(
        `<div><b-dropdown v-model="value" ${attributes}>
            <template #trigger><button class="open">Open</button></template>${content}
        </b-dropdown></div>`,
        { value: null as string | null },
    )
const openWithMouse = async () => {
    await userEvent.click($('.open'))
    await expect.poll(isOpen).toBe(true)
    await settle()
}

// the pointer of the test before would open a hover menu
beforeEach(async () => {
    const corner = document.createElement('div')
    corner.style.cssText = 'position: fixed; bottom: 0; right: 0; width: 9px; height: 9px'
    document.body.append(corner)
    await userEvent.hover(corner)
    corner.remove()
})

describe('in the menu', () => {
    it('the arrow keys move the focus and do not scroll the page', async () => {
        mountMenu()
        makePageScroll()
        await openWithMouse()
        await userEvent.tab()
        expect(focused()).toBe('Item 1')
        for (const [key, text] of [
            ['ArrowDown', 'Item 2'],
            ['End', 'Item 3'],
            ['ArrowDown', 'Item 3'],
            ['ArrowUp', 'Item 2'],
            ['Home', 'Item 1'],
            ['ArrowUp', 'Item 1'],
        ]) {
            await press(key)
            expect(focused()).toBe(text)
        }
        await settle()
        expect(window.scrollY).toBe(0)
    })

    it('letters find an item', async () => {
        mountMenu(
            'append-to-body',
            ['Edit', 'Duplicate', 'Delete', 'Download']
                .map((text) => `<b-dropdown-item>${text}</b-dropdown-item>`)
                .join(''),
        )
        $('.open').focus()
        await press('Enter')
        await expect.poll(focused).toBe('Edit')
        await userEvent.keyboard('do')
        expect(focused()).toBe('Download')
        await new Promise((resolve) => setTimeout(resolve, 600))
        await userEvent.keyboard('dd')
        expect(focused()).toBe('Delete')
    })

    it('Space is a part of a name, and does not scroll or choose', async () => {
        const state = mount(
            `<b-dropdown v-model="value"><template #trigger><button class="open">Open</button></template>
                <b-dropdown-item value="copy">Copy</b-dropdown-item>
                <b-dropdown-item value="row">Delete row</b-dropdown-item>
                <b-dropdown-item value="all">Delete all</b-dropdown-item></b-dropdown>`,
            { value: null as string | null },
        )
        makePageScroll()
        $('.open').focus()
        await press('Enter')
        await expect.poll(focused).toBe('Copy')
        await userEvent.keyboard('delete a')
        expect(focused()).toBe('Delete all')
        await settle()
        expect(state.value).toBeNull()
        expect(window.scrollY).toBe(0)
        await new Promise((resolve) => setTimeout(resolve, 500))
        await press('Space')
        await expect.poll(() => state.value).toBe('all')
    })

    it('a menu that scrolls shows the item with the focus', async () => {
        mountMenu('scrollable max-height="100"', items(20))
        await openWithMouse()
        // Tab stops at the box that scrolls first in Firefox
        $(part('dropdown.item')).focus()
        const isShown = () => {
            const item = document.activeElement!.getBoundingClientRect()
            const box = $(part('dropdown.content')).getBoundingClientRect()
            return item.top >= box.top - 1 && item.bottom <= box.bottom + 1
        }
        await press('End')
        expect(focused()).toBe('Item 20')
        await expect.poll(isShown).toBe(true)
        await press('Home')
        expect(focused()).toBe('Item 1')
        await expect.poll(isShown).toBe(true)
    })
})

it.each([
    ['menu', 'menuitem'],
    ['listbox', 'option'],
    ['list', 'listitem'],
    ['', ''],
])('axe finds nothing in an open menu with the role "%s"', async (role, itemRole) => {
    mount(
        `<main><b-dropdown aria-role="${role || undefined}" :model-value="1">
            <template #trigger><button class="open">Open</button></template>
            <b-dropdown-item aria-role="${itemRole}" :value="1">One</b-dropdown-item>
            <b-dropdown-item aria-role="${itemRole}" disabled>Two</b-dropdown-item>
        </b-dropdown></main>`.replace('aria-role="undefined"', ''),
    )
    await openWithMouse()
    const { violations } = await axe.run(document.body, {
        runOnly: { type: 'tag', values: ['cat.aria', 'cat.structure', 'cat.keyboard'] },
    })
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})

describe.each(['click', 'hover'])('a key on the trigger, with the %s trigger,', (trigger) => {
    it.each([
        ['Enter', '', 'Item 1'],
        ['Space', '', 'Item 1'],
        ['ArrowDown', '', 'Item 1'],
        ['ArrowUp', '', 'Item 3'],
        ['Enter', 'append-to-body', 'Item 1'],
        ['ArrowUp', 'append-to-body', 'Item 3'],
    ])('%s %s opens the menu and goes to %s', async (key, attributes, text) => {
        mountMenu(`:triggers="['${trigger}']" ${attributes}`)
        $('.open').focus()
        await press(key)
        await expect.poll(focused).toBe(text)
        await settle()
        expect(isOpen()).toBe(true)
        await press('Escape')
        await expect.poll(isOpen).toBe(false)
        expect(focused()).toBe('Open')
    })
})

it('chooses an item with the keyboard only', async () => {
    const state = mountMenu('aria-role="listbox"')
    $('.open').focus()
    for (const [keys, value] of [
        [['Enter', 'ArrowDown', 'Enter'], '2'],
        // from the selected item
        [['ArrowDown', 'ArrowDown', 'Space'], '3'],
    ] as const) {
        for (const key of keys) {
            await press(key)
            await settle()
        }
        expect(state.value).toBe(value)
        expect(isOpen()).toBe(false)
        expect(focused()).toBe('Open')
    }
})

it('leaves the focus where it is when the mouse opens the menu', async () => {
    mountMenu()
    $('.open').focus()
    await openWithMouse()
    expect(focused()).toBe('Open')
})

it.each(['', 'append-to-body', 'append-to-body position="is-auto-right"'])(
    'does not scroll the page when it opens with "%s"',
    async (attributes) => {
        mount(
            `<div style="height: 6000px; padding-top: 3000px"><b-dropdown ${attributes}>
                <template #trigger><button class="open">Open</button></template>${items(3)}
            </b-dropdown></div>`,
        )
        onTestFinished(() => window.scrollTo(0, 0))
        window.scrollTo(0, 2800)
        $('.open').focus({ preventScroll: true })
        for (const key of ['Enter', 'ArrowUp', 'ArrowDown']) {
            await press(key)
            await expect.poll(isOpen).toBe(true)
            await settle()
            expect(focused()).toBe(key === 'ArrowUp' ? 'Item 3' : 'Item 1')
            expect(window.scrollY).toBe(2800)
            await press('Escape')
            await expect.poll(isOpen).toBe(false)
        }
    },
)

it('does not follow a link while Enter is still down', async () => {
    const link = '<b-dropdown-item has-link><a href="#followed">Link</a></b-dropdown-item>'
    onTestFinished(() => history.replaceState(null, '', ' '))
    mountMenu('', link)
    $('.open').focus()
    await userEvent.keyboard('{Enter>99/}')
    expect(focused()).toBe('Link')
    await settle()
    expect(location.hash).toBe('')
    await press('Enter')
    await expect.poll(() => location.hash).toBe('#followed')
})

it('works in a menu that covers a small screen', async () => {
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(400, 800)
    mountMenu()
    await openWithMouse()
    expect(focused()).not.toBe('Item 1')
    await press('Escape')
    await expect.poll(isOpen).toBe(false)
    $('.open').focus()
    await press('Enter')
    await expect.poll(focused).toBe('Item 1')
    await press('ArrowDown')
    expect(focused()).toBe('Item 2')
})

it('works the same from right to left', async () => {
    mount(
        `<div dir="rtl"><b-dropdown><template #trigger><button class="open">Open</button></template>
            ${items(3)}</b-dropdown></div>`,
    )
    $('.open').focus()
    await press('ArrowDown')
    await expect.poll(focused).toBe('Item 1')
    await press('ArrowDown')
    expect(focused()).toBe('Item 2')
    for (const key of ['ArrowLeft', 'ArrowRight']) {
        await press(key)
        expect(focused()).toBe('Item 2')
    }
})

it.each(['', 'append-to-body'])('stays in a menu in a modal with "%s"', async (attributes) => {
    const state = mount(
        `<b-modal v-model="open"><div class="box">
            <b-dropdown ${attributes}><template #trigger><button class="open">Open</button></template>
                ${items(2)}</b-dropdown>
            <button>After</button></div></b-modal>`,
        { open: true },
    )
    await settle()
    $('.open').focus()
    await press('ArrowDown')
    await expect.poll(focused).toBe('Item 1')
    await press('ArrowDown')
    await press('ArrowDown')
    expect(focused()).toBe('Item 2')
    await press('Escape')
    await expect.poll(isOpen).toBe(false)
    expect(state.open).toBe(true)
    expect(focused()).toBe('Open')
    await press('Escape')
    await expect.poll(() => state.open).toBe(false)
})

it.each([
    ...['text', 'search', 'number', 'date', 'time', 'month', 'range', 'radio'].map(
        (type) => `<input type="${type}" class="open">`,
    ),
    '<textarea class="open"></textarea>',
    '<p contenteditable="true" class="open">Text</p>',
])('leaves the arrow keys to %s in the trigger', async (field) => {
    mount(`<b-dropdown><template #trigger>${field}</template>${items(3)}</b-dropdown>`)
    $('.open').focus()
    for (const key of ['ArrowDown', 'ArrowUp']) {
        await press(key)
        await settle()
        expect(isOpen()).toBe(false)
        expect(document.activeElement).toBe($('.open'))
    }
})

describe('when the item with the focus goes away', () => {
    const mountWith = (directive: string, attributes: string, before = '') =>
        mount(
            `<b-dropdown ${attributes}><template #trigger><button class="open">Open</button></template>
                ${before}
                <template v-for="name in ['Apple', 'Berry', 'Cherry']" :key="name">
                    <b-dropdown-item ${directive}="!hidden.includes(name)">{{ name }}</b-dropdown-item>
                </template>
            </b-dropdown>`,
            { hidden: [] as string[] },
        )
    const variants = ['v-if', 'v-show'].flatMap((directive) =>
        ['', 'append-to-body'].map((attributes) => [directive, attributes]),
    )

    it.each(variants)('%s, "%s", the keys go on', async (directive, attributes) => {
        const state = mountWith(directive, attributes)
        $('.open').focus()
        await press('Enter')
        await expect.poll(focused).toBe('Apple')
        await press('ArrowDown')
        state.hidden = ['Berry']
        await expect.poll(focused).toBe('Cherry')
        await press('ArrowUp')
        expect(focused()).toBe('Apple')
        expect(isOpen()).toBe(true)
    })

    it.each(variants)('%s, "%s", a search gets the focus', async (directive, attributes) => {
        const state = mountWith(directive, attributes, '<input class="field">')
        $('.open').focus()
        await press('Enter')
        await expect.poll(() => document.activeElement).toBe($('.field'))
        await press('ArrowDown')
        expect(focused()).toBe('Apple')
        state.hidden = ['Apple', 'Berry', 'Cherry']
        await expect.poll(() => document.activeElement).toBe($('.field'))
        state.hidden = ['Apple']
        await settle()
        await press('ArrowDown')
        expect(focused()).toBe('Berry')
    })

    it.each(variants)(
        '%s, "%s", a click does not go to a search',
        async (directive, attributes) => {
            const state = mountWith(
                directive,
                `:close-on-click="false" ${attributes}`,
                '<input class="field">',
            )
            await openWithMouse()
            await userEvent.click($(part('dropdown.item')))
            expect(focused()).toBe('Apple')
            state.hidden = ['Apple']
            await expect.poll(focused).toBe('Berry')
            // from here on with the keyboard
            await press('ArrowDown')
            expect(focused()).toBe('Cherry')
            state.hidden = ['Apple', 'Cherry']
            await expect.poll(() => document.activeElement).toBe($('.field'))
        },
    )

    it.each(variants)('%s, "%s", the focus stays outside', async (directive, attributes) => {
        const state = mountWith(directive, `:can-close="false" ${attributes}`)
        await openWithMouse()
        $(part('dropdown.item')).focus()
        await userEvent.click(document.body, { position: { x: 600, y: 500 } })
        expect(document.activeElement).toBe(document.body)
        state.hidden = ['Apple']
        await settle()
        expect(document.activeElement).toBe(document.body)
        expect(isOpen()).toBe(true)
    })
})

/* Content with keys of its own. */
describe('leaves the keys to', () => {
    it('the days of a datepicker', async () => {
        mount('<b-datepicker :mobile-native="false" v-model="date" />', {
            date: new Date(2026, 4, 13) as Date | null,
        })
        $('input').focus()
        await press('ArrowDown')
        await settle()
        expect(isOpen()).toBe(false)
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await settle()
        const days = Array.from(
            document.querySelectorAll<HTMLElement>(`${part('datepicker.day')}[role="button"]`),
        )
        days.find(({ textContent }) => textContent?.trim() === '13')!.focus()
        await press('ArrowDown')
        await expect.poll(focused).toBe('20')
        await press('ArrowRight')
        await expect.poll(focused).toBe('21')
    })

    it('the selects of a timepicker', async () => {
        mount('<b-timepicker :mobile-native="false" v-model="time" />', {
            time: new Date(2026, 4, 13, 9, 30) as Date | null,
        })
        $('input').focus()
        await press('ArrowDown')
        await settle()
        expect(isOpen()).toBe(false)
    })

    it('the sliders of a colorpicker', async () => {
        mount('<b-colorpicker />')
        $('button').focus()
        await press('ArrowDown')
        await settle()
        expect(isOpen()).toBe(false)
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await settle()
        const thumb = $(`${part('dropdown.menu')} [role="slider"]`)
        thumb.focus()
        const before = Number(thumb.ariaValueNow)
        await press('ArrowUp')
        await settle()
        expect(document.activeElement).toBe(thumb)
        expect(Math.abs(Number(thumb.ariaValueNow) - before)).toBeLessThanOrEqual(1)
    })

    it('a tree', async () => {
        mount(
            `<b-dropdown><template #trigger><button class="open">Open</button></template>
                <b-tree :data="data" />
            </b-dropdown>`,
            { data: ['A', 'B', 'C'].map((label) => ({ id: label, label })) },
        )
        $('.open').focus()
        await press('ArrowDown')
        await expect.poll(isOpen).toBe(true)
        await settle()
        expect(focused()).toBe('Open')
        await userEvent.tab()
        expect(focused()).toBe('A')
        await press('ArrowDown')
        expect(focused()).toBe('B')
    })

    it('a theme switcher, which moves the focus itself', async () => {
        mount('<b-theme-switcher variant="dropdown" />')
        const isChecked = () => (document.activeElement as HTMLInputElement).checked
        $('button').focus()
        for (const key of ['Enter', 'ArrowDown']) {
            await press(key)
            await expect.poll(isOpen).toBe(true)
            await settle()
            expect(isChecked()).toBe(true)
            await press('Escape')
            await expect.poll(isOpen).toBe(false)
            expect(document.activeElement).toBe($('button'))
        }
    })
})

/* What the switch keeps as it was. */
describe('without the menu keys', () => {
    const off = ':keyboard-navigation="false"'

    it('a key opens the menu and the page scrolls', async () => {
        mountMenu(off)
        makePageScroll()
        $('.open').focus()
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await settle()
        expect(focused()).toBe('Open')
        await userEvent.tab()
        expect(focused()).toBe('Item 1')
        await press('ArrowDown')
        expect(focused()).toBe('Item 1')
        await expect.poll(() => window.scrollY).toBeGreaterThan(0)
    })

    it('Tab does not reach a menu in the body', async () => {
        mountMenu(`${off} append-to-body`, items(2))
        const after = document.createElement('button')
        after.textContent = 'After'
        $('.open').closest(part('dropdown'))!.after(after)
        $('.open').focus()
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await settle()
        await userEvent.tab()
        expect(focused()).toBe('After')
    })
})

describe('a link in a disabled item', () => {
    const mountLink = (attributes: string) => {
        onTestFinished(() => history.replaceState(null, '', ' '))
        mount(
            `<b-dropdown><template #trigger><button class="open">Open</button></template>
                <b-dropdown-item has-link ${attributes}><a class="link" href="#followed">Link</a>
            </b-dropdown-item></b-dropdown>`,
        )
        $('.open').focus()
    }
    const follow = {
        Enter: () => press('Enter'),
        'the mouse': () => userEvent.click($('.link'), { force: true }),
    }

    it.each(Object.keys(follow) as (keyof typeof follow)[])(
        'does nothing with %s, unlike in other items',
        async (way) => {
            for (const [attributes, hash] of [
                ['disabled', ''],
                ['', '#followed'],
            ]) {
                mountLink(attributes)
                await press('Enter')
                await expect.poll(focused).toBe('Link')
                await settle()
                await follow[way]()
                await settle()
                expect(location.hash).toBe(hash)
                document.querySelector(part('dropdown'))!.parentElement!.replaceChildren()
            }
        },
    )

    it('does not open a tab with the middle button', async () => {
        const prevented: boolean[] = []
        const onAuxclick = (event: Event) => {
            prevented.push(event.defaultPrevented)
            event.preventDefault()
        }
        document.addEventListener('auxclick', onAuxclick)
        onTestFinished(() => document.removeEventListener('auxclick', onAuxclick))
        mountLink('disabled')
        await press('Enter')
        await expect.poll(focused).toBe('Link')
        await settle()
        await userEvent.click($('.link'), { force: true, button: 'middle' })
        await expect.poll(() => prevented).toEqual([true])
    })
})

it.each(['', 'vertical'])('tabs move when an app prevents their keys, "%s"', async (attributes) => {
    mount(
        `<div @keydown.capture.prevent><b-tabs ${attributes}>
            <b-tab-item label="A" /><b-tab-item label="B" />
        </b-tabs></div>`,
    )
    await expect.poll(() => $('[role="tab"]')).toBeTruthy()
    $('[role="tab"]').focus()
    await press(attributes ? 'ArrowDown' : 'ArrowRight')
    expect(focused()).toBe('B')
})

it('does not move the focus of the vertical tabs around it', async () => {
    mount(
        `<b-tabs vertical><b-tab-item label="A" /><b-tab-item label="B" />
            <template #end><b-dropdown><template #trigger>
                <button class="open">Open</button></template>${items(3)}</b-dropdown></template>
        </b-tabs>`,
    )
    $('.open').focus()
    await press('ArrowDown')
    await expect.poll(focused).toBe('Item 1')
    await settle()
    expect(focused()).toBe('Item 1')
    for (const text of ['Item 2', 'Item 3', 'Item 3']) {
        await press('ArrowDown')
        expect(focused()).toBe(text)
    }
    await press('Escape')
    await expect.poll(isOpen).toBe(false)
    $('[role="tab"]').focus()
    await press('ArrowDown')
    expect(focused()).toBe('B')
})

it('a tree works when an app prevents its keys', async () => {
    const { clicked } = mount(
        `<b-tree :data="[{ id: 1, label: 'A' }, { id: 2, label: 'B' }]" selection-mode="checkbox"
            @keydown.capture.prevent @node-click="clicked.push($event.id)" />`,
        { clicked: [] as number[] },
    )
    const nodes = document.querySelectorAll<HTMLElement>('[role="treeitem"]')
    nodes[0].focus()
    await press('ArrowDown')
    expect(document.activeElement).toBe(nodes[1])
    await press('Enter')
    expect(clicked).toEqual([2])
    nodes[0].querySelector('input')!.focus()
    await press('ArrowDown')
    expect(document.activeElement).toBe(nodes[1])
})

it('a tree in a node of another tree moves by itself', async () => {
    mount(
        `<b-tree :data="[{ id: 1, label: 'A' }, { id: 2, label: 'B' }]">
            <template #default="{ data }">{{ data.label }}
                <b-tree v-if="data.id === 1" class="inner"
                    :data="['C', 'D', 'E'].map((label) => ({ id: label, label }))" /></template>
        </b-tree>`,
    )
    $('.inner [role="treeitem"]').focus()
    await press('ArrowDown')
    expect(focused()).toBe('D')
})

it('does not move the focus of the tree around it, or choose its node', async () => {
    const { clicked } = mount(
        `<b-tree :data="[{ id: 1, label: 'A' }, { id: 2, label: 'B' }]"
            @node-click="clicked.push($event.id)">
            <template #default="{ data }">{{ data.label }}<b-dropdown v-if="data.id === 1">
                <template #trigger><button class="open">Open</button></template>${items(3)}
            </b-dropdown></template>
        </b-tree>`,
        { clicked: [] as number[] },
    )
    $('.open').focus()
    await press('ArrowDown')
    await settle()
    expect(isOpen()).toBe(true)
    expect(focused()).toBe('Item 1')
    for (const [key, text] of [
        ['ArrowDown', 'Item 2'],
        ['End', 'Item 3'],
        ['ArrowDown', 'Item 3'],
        ['Home', 'Item 1'],
    ]) {
        await press(key)
        expect(focused()).toBe(text)
    }
    await press('Enter')
    await expect.poll(isOpen).toBe(false)
    expect(focused()).toBe('Open')
    expect(clicked).toEqual([])

    const nodes = document.querySelectorAll<HTMLElement>('[role="treeitem"]')
    nodes[0].focus()
    await press('ArrowDown')
    expect(document.activeElement).toBe(nodes[1])
    await press('Enter')
    expect(clicked).toEqual([2])
})

describe.each(['', 'append-to-body', 'append-to-body aria-role="listbox"'])(
    'a menu with a search field, "%s"',
    (attributes) => {
        const mountSearch = () =>
            mount(
                `<b-dropdown v-model="value" ${attributes}>
                    <template #trigger><button class="open">Open</button></template>
                    <b-dropdown-item custom :focusable="false">
                        <b-input v-model="text" placeholder="Search" />
                    </b-dropdown-item>
                    <b-dropdown-item v-for="name in ['Apple', 'Apricot', 'Berry'].filter((name) =>
                        name.toLowerCase().includes(text))" :key="name" :value="name">
                        {{ name }}</b-dropdown-item>
                </b-dropdown>`,
                { value: null as string | null, text: '' },
            )
        const isInField = () => document.activeElement === $('input')

        it.each(['Enter', 'Space', 'ArrowDown'])('opened with %s, finds an item', async (key) => {
            const state = mountSearch()
            makePageScroll()
            $('.open').focus()
            await press(key)
            await expect.poll(isInField).toBe(true)
            await settle()
            await userEvent.keyboard('ap')
            expect(state.text).toBe('ap')
            await press('ArrowDown')
            expect(focused()).toBe('Apple')
            await press('ArrowDown')
            expect(focused()).toBe('Apricot')
            await press('ArrowUp')
            await press('ArrowUp')
            expect(isInField()).toBe(true)
            // the cursor is where it was
            await userEvent.keyboard('r')
            expect(state.text).toBe('apr')
            await press('ArrowDown')
            await press('Enter')
            await expect.poll(isOpen).toBe(false)
            expect(state.value).toBe('Apricot')
            expect(focused()).toBe('Open')
            expect(window.scrollY).toBe(0)
        })

        it('gets the focus before there are results', async () => {
            const state = mountSearch()
            state.text = 'xyz'
            $('.open').focus()
            await press('Enter')
            await expect.poll(isInField).toBe(true)
            state.text = 'berry'
            await expect
                .poll(() => document.querySelectorAll(`a${part('dropdown.item')}`).length)
                .toBe(1)
            await press('ArrowDown')
            expect(focused()).toBe('Berry')
        })

        it('types nothing while the key that opened it is still down', async () => {
            const state = mountSearch()
            // the trigger itself, which opens the menu at once
            $(part('dropdown.trigger')).focus()
            await userEvent.keyboard('[Space>20/]')
            await expect.poll(isInField).toBe(true)
            await settle()
            expect(state.text).toBe('')
            expect(isOpen()).toBe(true)
        })

        it('leaves the focus alone when the mouse opens it', async () => {
            mountSearch()
            await openWithMouse()
            expect(isInField()).toBe(false)
            await userEvent.click($('input'))
            await press('ArrowDown')
            expect(focused()).toBe('Apple')
        })
    },
)

describe.each(['', 'append-to-body'])('a context menu, "%s"', (attributes) => {
    const mountArea = () =>
        mount(
            `<b-dropdown :triggers="['contextmenu']" ${attributes}>
                <template #trigger><button>First</button>
                    <button class="open">Open</button></template>${items(3)}</b-dropdown>`,
        )

    it.each(['{ContextMenu}', '{Shift>}{F10}{/Shift}'])('goes to an item with %s', async (keys) => {
        mountArea()
        $('.open').focus()
        await userEvent.keyboard(keys)
        // Playwright's Firefox and WebKit don't ask for the menu. A real Firefox does, with this
        // event. Safari may not have such a key.
        if (server.browser !== 'chromium') {
            const init = { bubbles: true, cancelable: true, button: 0, detail: 1 }
            $('.open').dispatchEvent(new MouseEvent('contextmenu', init))
        }
        await expect.poll(isOpen).toBe(true)
        await expect.poll(focused).toBe('Item 1')
        await press('ArrowDown')
        expect(focused()).toBe('Item 2')
        await press('Enter')
        await expect.poll(isOpen).toBe(false)
        expect(focused()).toBe('Open')
    })

    it('leaves the focus alone with the right button', async () => {
        mountArea()
        $('.open').focus()
        await userEvent.click($('.open'), { button: 'right' })
        await expect.poll(isOpen).toBe(true)
        await settle()
        expect(focused()).toBe('Open')
    })
})

describe('Tab without trap-focus', () => {
    const mountBetween = (attributes: string, content = items(3), wrap = (html: string) => html) =>
        mount(
            wrap(`<button>Before</button>
                <b-dropdown :trap-focus="false" ${attributes}>
                    <template #trigger><button class="open">Open</button></template>${content}
                </b-dropdown>
                <button>After</button>`),
            { open: true },
        )
    const openWithKey = async () => {
        $('.open').focus()
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await settle()
        expect(focused()).toBe('Item 1')
    }
    const expectClosed = async (text: string) => {
        await expect.poll(isOpen).toBe(false)
        await settle()
        expect(isOpen()).toBe(false)
        expect(focused()).toBe(text)
    }

    it.each([
        ['', 'After'],
        [`:triggers="['hover']"`, 'After'],
        ['append-to-body', 'Open'],
        ['append-to-body scrollable max-height="60"', 'Open'],
    ])('closes the menu after the last item, "%s"', async (attributes, next) => {
        mountBetween(attributes)
        await openWithKey()
        // from item to item, as before
        await userEvent.tab()
        expect(focused()).toBe('Item 2')
        await settle()
        expect(isOpen()).toBe(true)
        await userEvent.tab()
        await userEvent.tab()
        await expectClosed(next)
        if (next === 'Open') await userEvent.tab()
        expect(focused()).toBe('After')
    })

    it.each(['', 'append-to-body', 'append-to-body scrollable max-height="60"'])(
        'closes the menu before the first item, "%s"',
        async (attributes) => {
            mountBetween(attributes)
            await openWithKey()
            await userEvent.tab({ shift: true })
            // a box that scrolls is a stop in Firefox
            if (isOpen() && document.activeElement!.matches(part('dropdown.content'))) {
                await userEvent.tab({ shift: true })
            }
            await expectClosed('Open')
            expect(document.activeElement).toBe($('.open'))
        },
    )

    it('counts what is inside of the items', async () => {
        mountBetween(
            'append-to-body',
            `${items(1)}<b-dropdown-item custom :focusable="false">
                <button>Last</button></b-dropdown-item>`,
        )
        await openWithKey()
        await userEvent.tab()
        expect(focused()).toBe('Last')
        await userEvent.tab()
        await expectClosed('Open')
    })

    describe('with other content at the end of a menu in the body', () => {
        const mountContent = (content: string, attributes = '') =>
            mountBetween(
                `append-to-body ${attributes}`,
                `${items(1)}<b-dropdown-item custom :focusable="false">${content}</b-dropdown-item>`,
            )
        const radios = (checked: number) =>
            [1, 2, 3]
                .map((i) => `<input type="radio" name="size" ${i === checked ? 'checked' : ''}>`)
                .join('')
        const focusedRadio = () =>
            Array.from(document.querySelectorAll('input')).indexOf(
                document.activeElement as HTMLInputElement,
            ) + 1

        it.each([0, 1, 2, 3])(
            'knows that radio buttons are one stop, checked: %i',
            async (checked) => {
                mountContent(radios(checked))
                await openWithKey()
                await userEvent.tab()
                expect(focusedRadio()).toBe(checked || 1)
                await userEvent.tab()
                await expectClosed('Open')
                expect(document.activeElement).toBe($('.open'))
            },
        )

        it('knows that radio buttons are one stop at the start', async () => {
            mountBetween('append-to-body', `${radios(3)}${items(1)}`)
            await openWithKey()
            await userEvent.tab({ shift: true })
            expect(focusedRadio()).toBe(3)
            await userEvent.tab({ shift: true })
            await expectClosed('Open')
            expect(document.activeElement).toBe($('.open'))
        })

        it.each([':triggers="[\'click\']"', ':triggers="[\'focus\']"'])(
            'goes through the buttons of a web component, %s',
            async (attributes) => {
                if (!customElements.get('test-buttons')) {
                    customElements.define(
                        'test-buttons',
                        class extends HTMLElement {
                            constructor() {
                                super()
                                this.attachShadow({ mode: 'open' }).innerHTML =
                                    '<button>One</button><button>Two</button>'
                            }
                        },
                    )
                }
                mountContent('<component is="test-buttons" />', attributes)
                $('.open').focus()
                if (attributes.includes('click')) await press('Enter')
                await expect.poll(isOpen).toBe(true)
                await settle()
                $(part('dropdown.item')).focus()
                const { shadowRoot } = document.querySelector('test-buttons')!
                for (const name of ['One', 'Two']) {
                    await userEvent.tab()
                    expect(shadowRoot!.activeElement?.textContent).toBe(name)
                    await settle()
                    expect(isOpen()).toBe(true)
                }
                await userEvent.tab()
                await expectClosed('Open')
                expect(document.activeElement).toBe($('.open'))
            },
        )

        // Safari doesn't let the keyboard reach a box only because it scrolls
        it.skipIf(server.browser === 'webkit')('stops at a box that scrolls', async () => {
            mountContent(
                '<div class="box-that-scrolls" style="height: 30px; overflow: auto"><p style="height: 200px">Text</p></div>',
            )
            await openWithKey()
            await userEvent.tab()
            expect(document.activeElement).toBe($('.box-that-scrolls'))
            expect(isOpen()).toBe(true)
            await userEvent.tab()
            await expectClosed('Open')
            expect(document.activeElement).toBe($('.open'))
        })
    })

    it.each(['', 'append-to-body'])('stays in a modal around it, "%s"', async (attributes) => {
        const state = mountBetween(
            attributes,
            items(1),
            (html) => `<b-modal v-model="open" :can-cancel="['escape']"><div class="box">
                ${html.replace('<button>After</button>', '')}</div></b-modal>`,
        )
        await settle()
        await openWithKey()
        await userEvent.tab()
        await expect.poll(isOpen).toBe(false)
        if (attributes) await userEvent.tab()
        expect(focused()).toBe('Before')
        expect(state.open).toBe(true)
    })

    it.each(['', 'append-to-body'])(
        'returns to where a context menu began, "%s"',
        async (attrs) => {
            mount(
                `<b-dropdown :trap-focus="false" :triggers="['contextmenu']" ${attrs}>
                <template #trigger><button>First</button>
                    <button class="open">Open</button></template>${items(1)}</b-dropdown>`,
            )
            $('.open').focus()
            $('.open').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
            await expect.poll(isOpen).toBe(true)
            $(part('dropdown.item')).focus()
            await userEvent.tab({ shift: true })
            await expectClosed('Open')
        },
    )

    it.each(['', 'append-to-body'])(
        'does not open it again with the focus, "%s"',
        async (attrs) => {
            mountBetween(`:triggers="['focus']" ${attrs}`)
            $('.open').focus()
            await expect.poll(isOpen).toBe(true)
            await settle()
            await press('ArrowDown')
            expect(focused()).toBe('Item 1')
            await userEvent.tab({ shift: true })
            await expectClosed('Open')
        },
    )

    it.each([
        [':keyboard-navigation="false"'],
        ['aria-role="dialog"'],
        [':can-close="false"'],
        [`:can-close="['escape']"`],
    ])('leaves the menu open with %s', async (attributes) => {
        mountBetween(attributes, items(1))
        await openWithMouse()
        $(part('dropdown.item')).focus()
        await userEvent.tab()
        expect(focused()).toBe('After')
        await settle()
        expect(isOpen()).toBe(true)
    })

    it('stays in the menu with trap-focus', async () => {
        mount(`<b-dropdown><template #trigger><button class="open">Open</button></template>
            ${items(3)}</b-dropdown><button>After</button>`)
        await openWithKey()
        await userEvent.tab({ shift: true })
        expect(focused()).toBe('Item 3')
        await userEvent.tab()
        expect(focused()).toBe('Item 1')
        await settle()
        expect(isOpen()).toBe(true)
    })

    it('leaves an inline menu as it is', async () => {
        mountBetween('inline', items(1))
        $(part('dropdown.item')).focus()
        await userEvent.tab()
        expect(focused()).toBe('After')
        expect(isOpen()).toBe(true)
    })
})

const PLAIN = '<b-dropdown-item value="a">A</b-dropdown-item>'
const SEPARATOR = '<b-dropdown-item separator />'
const LINK = '<b-dropdown-item has-link><a href="#a">A</a></b-dropdown-item>'
const CUSTOM = '<b-dropdown-item custom>Text</b-dropdown-item>'
const TEXT = '<b-dropdown-item custom :focusable="false">Logged in as Ada</b-dropdown-item>'

// without a role on the items, axe reports the menu, because of what is inside
it.each([
    ['aria-role="menu"', PLAIN + SEPARATOR + CUSTOM + LINK],
    ['aria-role="menu" model-value="a"', PLAIN + SEPARATOR + CUSTOM + LINK],
    [`aria-role="menu" multiple :model-value="['a']"`, PLAIN + SEPARATOR + CUSTOM + LINK],
    ['aria-role="listbox" model-value="a"', TEXT + PLAIN + SEPARATOR + CUSTOM],
    [`aria-role="listbox" multiple :model-value="['a']"`, PLAIN + SEPARATOR + CUSTOM],
    ['aria-role="list"', PLAIN + SEPARATOR + CUSTOM + LINK],
])('axe finds nothing in a menu with %s and all kinds of items', async (attributes, content) => {
    mount(`<main><b-dropdown ${attributes}>
        <template #trigger><button class="open">Open</button></template>${content}
    </b-dropdown></main>`)
    await openWithMouse()
    const { violations } = await axe.run(document.querySelector('main')!)
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
