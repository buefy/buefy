import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import { part } from '../test-adapters/parts'

const sizes = ['', 'is-small', 'is-medium', 'is-large', 'is-size-3']

it.each(sizes.flatMap((size) => ['ltr', 'rtl'].map((dir) => [size, dir])))(
    'keeps the name close to its checkbox, with the size "%s" in a %s page',
    (size, dir) => {
        document.documentElement.dir = dir
        onTestFinished(() => document.documentElement.removeAttribute('dir'))
        mount(
            `<b-tree :data="[{ id: 1, label: 'Fruit' }]" size="${size}" selection-mode="checkbox">
                <template #icon><i class="icon-start" /></template>
            </b-tree>`,
        )
        const box = document.querySelector(part('checkbox.check'))!.getBoundingClientRect()
        const icon = document.querySelector('.icon-start')!
        const { left } = icon.getBoundingClientRect()
        const gap = dir === 'rtl' ? box.left - left : left - box.right
        expect(gap / parseFloat(getComputedStyle(icon).fontSize)).toBeCloseTo(0.5, 1)
    },
)

it.each(['ltr', 'rtl'])('scales all parts of a node with the size, in a %s page', (dir) => {
    document.documentElement.dir = dir
    onTestFinished(() => document.documentElement.removeAttribute('dir'))
    const tree = (size: string) =>
        `<b-tree :data="state.data" ${size} selection-mode="checkbox" default-expand-all />`
    // as in the CSS of the icon font
    const style = document.createElement('style')
    style.textContent = '.mdi-24px.mdi::before { font-size: 24px }'
    document.head.append(style)
    onTestFinished(() => style.remove())
    mount(
        `<div style="width: 400px">${['', 'size="is-small"', 'size="is-medium"', 'size="is-large"'].map(tree).join('')}</div>`,
        { data: [{ id: 1, label: 'Fruit', children: [{ id: 2, label: 'Apple' }] }] },
    )
    const parts = (root: Element) => [
        ...Array.from(
            root.querySelectorAll(
                `.b-tree-node-content, ${part('icon')}, ${part('checkbox.check')}`,
            ),
            (el) => el.getBoundingClientRect().height,
        ),
        // the start of each name, for the indentation and the gaps
        ...Array.from(root.querySelectorAll('.b-tree-node-label'), (el) => {
            const [box, outer] = [el, root].map((e) => e.getBoundingClientRect())
            return dir === 'rtl' ? outer.right - box.right : box.left - outer.left
        }),
        ...Array.from(root.querySelectorAll(`${part('icon')} i`), (el) =>
            parseFloat(getComputedStyle(el, '::before').fontSize),
        ),
    ]
    const [normal, ...sized] = Array.from(document.querySelectorAll('.b-tree'), parts)
    const scales = [0.75, 1.25, 1.5]
    sized.forEach((sizes, i) => {
        sizes.forEach((size, part) => expect(size / normal[part]).toBeCloseTo(scales[i], 1))
    })
})

it('keeps the focus of a dropdown in front of the checkboxes that Tab skips', async () => {
    mount(
        `<div><b-dropdown trap-focus>
            <template #trigger><button>Open</button></template>
            <input class="search" />
            <b-tree :data="[{ id: 1, label: 'Fruit' }, { id: 2, label: 'Bread' }]" selection-mode="checkbox" />
        </b-dropdown><button>After</button></div>`,
    )
    await page.getByText('Open').click()
    const search = document.querySelector<HTMLElement>('.search')!
    await expect.element(page.elementLocator(search)).toBeVisible()
    const node = document.querySelector('[role="treeitem"]')
    search.focus()
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(node)
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(search)
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(document.activeElement).toBe(node)
})

it('puts the focus on the node of a clicked checkbox, without scrolling', async () => {
    const data = Array.from({ length: 9 }, (_, i) => ({ id: i, label: `Node ${i}` }))
    mount(
        `<div class="box" style="height: 100px; overflow: auto">
            <b-tree :data="state.data" selection-mode="checkbox" />
        </div>`,
        { data },
    )
    const box = document.querySelector('.box')!
    const nodes = document.querySelectorAll<HTMLElement>('[role="treeitem"]')
    // cuts a bit off the top of the node, but not off its checkbox. Chromium would then scroll to
    // the node when it gets the focus.
    box.scrollTop = nodes[4].getBoundingClientRect().top - box.getBoundingClientRect().top + 8
    const { scrollTop } = box
    nodes[4].querySelector<HTMLElement>(part('checkbox.check'))!.click()
    await expect.poll(() => nodes[4].ariaChecked).toBe('true')
    expect(document.activeElement).toBe(nodes[4])
    expect(Array.from(nodes, (node) => node.tabIndex).indexOf(0)).toBe(4)
    expect(box.scrollTop).toBe(scrollTop)
    await userEvent.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(nodes[5])
})

it('lets an app set the size of the icons', () => {
    const style = document.createElement('style')
    style.textContent = `.mdi-24px.mdi::before { font-size: 24px }
        .mdi-36px.mdi::before { font-size: 36px }
        .b-tree .icon { width: 50px }`
    // before the styles of Buefy, so that only a more specific selector wins
    document.head.prepend(style)
    onTestFinished(() => style.remove())
    mount(
        `<b-tree :data="[{ id: 1, label: 'Fruit' }]" size="is-small">
            <template #icon><b-icon icon="food" custom-size="mdi-36px" /></template>
        </b-tree>`,
    )
    const icon = document.querySelector(`.b-tree-node-content > ${part('icon')}`)!
    expect(icon.getBoundingClientRect().width).toBe(50)
    expect(getComputedStyle(icon.firstElementChild!, '::before').fontSize).toBe('36px')
})

describe('a control in a node', () => {
    const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
    const isOpen = () => !!$(part('dropdown.menu'))?.checkVisibility()

    /** A tree with a control in its first node, "Fruit", which is closed. */
    const mountControl = (control: string, attrs = '') => {
        const state = { own: 0, node: 0, text: 'ab', on: false, chosen: '' }
        const live = mount(
            `<b-tree :data="state.data" @node-click="state.node++" ${attrs}>
                <template #default="{ data }"><b class="name">{{ data.label }}</b>
                    <span v-if="data.id === 1">${control}</span></template>
            </b-tree>`,
            {
                ...state,
                data: [
                    { id: 1, label: 'Fruit', children: [{ id: 2, label: 'Apple' }] },
                    { id: 3, label: 'Bread' },
                ],
            },
        )
        return live as typeof state
    }
    const focusedNode = () =>
        document.activeElement!.closest('[role="treeitem"]')!.querySelector('.name')!.textContent
    const isOnNode = () => document.activeElement!.getAttribute('role') === 'treeitem'

    const button = '<button class="control" @click="state.own++">Edit</button>'
    const link = '<a class="control" href="#edit" @click="state.own++">Edit</a>'

    it.each([
        ['a button', button, ['Enter', 'Space']],
        [
            'a b-button',
            '<b-button class="control" @click="state.own++">Edit</b-button>',
            ['Enter', 'Space'],
        ],
        ['a link', link, ['Enter']],
    ])('%s gets a click from a key, as with the mouse', async (_, control, keys) => {
        const state = mountControl(control)
        onTestFinished(() => history.replaceState(null, '', ' '))
        await userEvent.click($('.control'))
        const withMouse = { own: state.own, node: state.node }
        expect(withMouse).toEqual({ own: 1, node: 1 })
        $('.control').focus()
        for (const key of keys) {
            Object.assign(state, { own: 0, node: 0 })
            await userEvent.keyboard(`[${key}]`)
            await expect.poll(() => state.own).toBe(1)
            expect({ own: state.own, node: state.node }).toEqual(withMouse)
        }
    })

    it('a click handler with .stop keeps the node out of it, with a key too', async () => {
        const state = mountControl(button.replace('@click', '@click.stop'))
        $('.control').focus()
        await userEvent.keyboard('[Enter][Space]')
        expect([state.own, state.node]).toEqual([2, 0])
    })

    it.each(['ltr', 'rtl'])('a text field can be edited, in a %s page', async (dir) => {
        document.documentElement.dir = dir
        onTestFinished(() => document.documentElement.removeAttribute('dir'))
        const state = mountControl('<b-input class="control" v-model="state.text" />')
        $('input').focus()
        await userEvent.keyboard('[Home]x[End]y z[Enter]')
        await userEvent.keyboard('[ArrowDown][ArrowUp][ArrowLeft][ArrowRight]')
        expect($('input')).toHaveProperty('value', 'xaby z')
        expect(document.activeElement).toBe($('input'))
        expect(state.node).toBe(0)
        expect($('[role="treeitem"]').getAttribute('aria-expanded')).toBe('false')
    })

    it('editable text can be edited', async () => {
        const state = mountControl('<i class="control" contenteditable="true">ab</i>')
        $('.control').focus()
        await userEvent.keyboard('[End]c d[ArrowLeft]-')
        expect($('.control').textContent!.replace(/\s/, ' ')).toBe('abc -d')
        expect(state.node).toBe(0)
    })

    it.each(['open', 'closed'] as const)('a field in an %s web component', async (mode) => {
        const name = `test-field-${mode}`
        let input!: HTMLInputElement
        customElements.define(
            name,
            class extends HTMLElement {
                connectedCallback() {
                    input = document.createElement('input')
                    this.attachShadow({ mode }).append(input)
                }
            },
        )
        const state = mountControl(`<component is="${name}" />`)
        input.focus()
        await userEvent.keyboard('a b[Enter]')
        expect(input.value).toBe('a b')
        expect(state.node).toBe(0)
        // nothing outside can tell what is in a closed one
        if (mode === 'closed') return
        await userEvent.keyboard('[ArrowLeft]c')
        expect(input.value).toBe('a cb')
    })

    it.each(['b-checkbox', 'b-switch'])('a %s changes once with Space', async (name) => {
        const state = mountControl(`<${name} v-model="state.on">On</${name}>`)
        $('input').focus()
        await userEvent.keyboard('[Space]')
        await expect.poll(() => state.on).toBe(true)
        await userEvent.keyboard('[Space]')
        await expect.poll(() => state.on).toBe(false)
    })

    it.each([
        ['ltr', 'ArrowRight', 'ArrowLeft'],
        ['rtl', 'ArrowLeft', 'ArrowRight'],
    ])('the arrow keys leave a button, in a %s page', async (dir, open, close) => {
        document.documentElement.dir = dir
        onTestFinished(() => document.documentElement.removeAttribute('dir'))
        const state = mountControl(button)
        $('.control').focus()
        await userEvent.keyboard(`[${open}]`)
        await expect.poll(() => $('[data-node-key="2"]')).toBeTruthy()
        await userEvent.keyboard(`[${open}]`)
        expect([focusedNode(), isOnNode()]).toEqual(['Apple', true])
        $('.control').focus()
        await userEvent.keyboard(`[${close}]`)
        await expect.poll(() => $('[data-node-key="2"]')).toBeNull()
        await userEvent.keyboard('[ArrowDown]')
        expect([focusedNode(), isOnNode()]).toEqual(['Bread', true])
        expect(state.node).toBe(0)
    })

    it('the checkbox of the node keeps its keys', async () => {
        const state = mountControl(button, 'selection-mode="checkbox"')
        const node = $('[role="treeitem"]')
        const isChecked = () => node.getAttribute('aria-checked')
        node.focus()
        await userEvent.keyboard('[Space]')
        await expect.poll(isChecked).toBe('true')
        expect(node.getAttribute('aria-expanded')).toBe('false')
        $('.b-tree-node-checkbox input').focus()
        await userEvent.keyboard('[Space]')
        await expect.poll(isChecked).toBe('false')
        await userEvent.keyboard('[ArrowDown]')
        expect(focusedNode()).toBe('Bread')
        expect([state.own, state.node]).toEqual([0, 0])
    })

    it('a button in a node that loads its children', async () => {
        const state: { own: number; loads: number } = mount(
            `<b-tree :data="[{ id: 1, label: 'A' }]" lazy :load="state.load"
                :expand-on-click-node="false">
                <template #default="{ data }"><button class="control" @click.stop="state.own++">
                    {{ data.label }}</button></template>
            </b-tree>`,
            {
                own: 0,
                loads: 0,
                load: async () => {
                    state.loads++
                    return [{ id: 2, label: 'B', isLeaf: true }]
                },
            },
        )
        $('.control').focus()
        await userEvent.keyboard('[Enter]')
        expect([state.own, state.loads]).toEqual([1, 0])
        await userEvent.keyboard('[ArrowRight]')
        await expect.poll(() => $('[data-node-key="2"]')).toBeTruthy()
        expect([state.own, state.loads]).toEqual([1, 1])
    })

    it.each(['Enter', 'Space'])('a dropdown opens from its button with %s', async (key) => {
        const state = mountControl(
            `<b-dropdown @change="(value) => (state.chosen = value)">
                <template #trigger><button class="control">More</button></template>
                <b-dropdown-item value="copy">Copy</b-dropdown-item>
                <b-dropdown-item value="move">Move</b-dropdown-item>
            </b-dropdown>`,
        )
        $('.control').focus()
        await userEvent.keyboard(`[${key}]`)
        await expect.poll(isOpen).toBe(true)
        await expect.poll(() => document.activeElement!.textContent!.trim()).toBe('Copy')
        await userEvent.keyboard('[ArrowDown][Enter]')
        await expect.poll(() => state.chosen).toBe('move')
        await expect.poll(isOpen).toBe(false)
        expect(document.activeElement).toBe($('.control'))
    })

    it('a button in a tree in a dropdown', async () => {
        const state = mount(
            `<b-dropdown><template #trigger><button class="open">Open</button></template>
                <b-tree :data="[{ id: 1, label: 'A' }, { id: 2, label: 'B' }]"
                    @node-click="state.node++">
                    <template #default="{ data }"><b class="name">{{ data.label }}</b>
                        <button class="control" @click.stop="state.own++">Edit</button></template>
                </b-tree>
            </b-dropdown>`,
            { own: 0, node: 0 },
        )
        await userEvent.click($('.open'))
        await expect.poll(isOpen).toBe(true)
        $('.control').focus()
        await userEvent.keyboard('[Enter][Space]')
        expect([state.own, state.node]).toEqual([2, 0])
        expect(isOpen()).toBe(true)
        await userEvent.keyboard('[ArrowDown]')
        expect([focusedNode(), isOnNode()]).toEqual(['B', true])
        await userEvent.keyboard('[Enter]')
        await expect.poll(() => state.node).toBe(1)
    })

    describe('that is disabled', () => {
        const mountDisabled = (control: string) =>
            mount(
                `<b-tree :data="state.data" default-expand-all @node-click="state.node++">
                    <template #default="{ data }"><b class="name">{{ data.label }}</b>
                        ${control}</template>
                </b-tree>`,
                {
                    own: [] as number[],
                    node: 0,
                    data: [
                        {
                            id: 1,
                            label: 'Fruit',
                            disabled: true,
                            children: [{ id: 2, label: 'Apple' }],
                        },
                    ],
                },
            )

        it('gives a button no key, but its children have theirs', async () => {
            const state = mountDisabled(
                '<button class="control" @click.stop="state.own.push(data.id)">Edit</button>',
            )
            const [inParent, inChild] = document.querySelectorAll<HTMLElement>('.control')
            inParent.focus()
            await userEvent.keyboard('[Enter][Space]')
            expect(state.own).toEqual([])
            inChild.focus()
            await userEvent.keyboard('[Enter][Space]')
            expect(state.own).toEqual([2, 2])
            expect(state.node).toBe(0)
        })

        it('lets people type spaces', async () => {
            const state = mountDisabled('<input class="control">')
            $('.control').focus()
            await userEvent.keyboard('a b[ArrowLeft]c[Enter]')
            expect($('.control')).toHaveProperty('value', 'a cb')
            expect(state.node).toBe(0)
        })

        it('leaves a key alone that a control has used', async () => {
            const state = mountDisabled(
                '<button class="control" @keydown.down.prevent>Edit</button>',
            )
            $('.control').focus()
            await userEvent.keyboard('[ArrowDown]')
            expect(document.activeElement).toBe($('.control'))
            expect(state.node).toBe(0)
        })
    })
})
