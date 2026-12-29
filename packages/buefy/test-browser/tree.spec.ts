import { page, userEvent } from 'vitest/browser'
import { expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'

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
        const box = document.querySelector('.check')!.getBoundingClientRect()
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
            root.querySelectorAll('.b-tree-node-content, .icon, .check'),
            (el) => el.getBoundingClientRect().height,
        ),
        // the start of each name, for the indentation and the gaps
        ...Array.from(root.querySelectorAll('.b-tree-node-label'), (el) => {
            const [box, outer] = [el, root].map((e) => e.getBoundingClientRect())
            return dir === 'rtl' ? outer.right - box.right : box.left - outer.left
        }),
        ...Array.from(root.querySelectorAll('.icon i'), (el) =>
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
    nodes[4].querySelector<HTMLElement>('.check')!.click()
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
    const icon = document.querySelector('.b-tree-node-content > .icon')!
    expect(icon.getBoundingClientRect().width).toBe(50)
    expect(getComputedStyle(icon.firstElementChild!, '::before').fontSize).toBe('36px')
})
