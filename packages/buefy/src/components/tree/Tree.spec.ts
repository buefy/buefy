import { describe, it, expect, vi, afterEach, beforeEach, onTestFinished } from 'vitest'
import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import { createSSRApp, markRaw, nextTick, reactive, version } from 'vue'
import { renderToString } from 'vue/server-renderer'
import type { VueWrapper } from '@vue/test-utils'
import Buefy from '../../index'
import BTree from './Tree.vue'
import BTreeNode from './TreeNode.vue'
import { BuefyOptions } from '../../utils/BuefyOptions'
import {
    computeCheckState,
    getDescendantKeys,
    mergeFields,
    DEFAULT_FIELDS,
} from '../../utils/TreeHelpers'
import type { TreeNodeData } from '../../utils/TreeHelpers'
import { anyPart, part } from '../../../test-adapters/parts'

const simpleData = [
    {
        id: '1',
        label: 'Root A',
        children: [
            { id: '1-1', label: 'Child A1', isLeaf: true },
            { id: '1-2', label: 'Child A2', isLeaf: true },
        ],
    },
    {
        id: '2',
        label: 'Root B',
        children: [{ id: '2-1', label: 'Child B1', isLeaf: true }],
    },
]

// ---------------------------------------------------------------------------
// TreeHelpers unit tests (pure functions, no component needed)
// ---------------------------------------------------------------------------

describe('TreeHelpers', () => {
    const fields = DEFAULT_FIELDS

    it('mergeFields applies partial overrides', () => {
        const merged = mergeFields({ label: 'name', children: 'kids' })
        expect(merged.label).toBe('name')
        expect(merged.children).toBe('kids')
        expect(merged.id).toBe('id')
    })

    it('computeCheckState returns checked for leaf in checkedKeys', () => {
        const node = { id: 'a', label: 'A' }
        expect(computeCheckState(node, ['a'], fields)).toBe('checked')
        expect(computeCheckState(node, [], fields)).toBe('unchecked')
    })

    it('computeCheckState returns indeterminate when some children checked', () => {
        const node = {
            id: 'p',
            label: 'Parent',
            children: [
                { id: 'c1', label: 'C1' },
                { id: 'c2', label: 'C2' },
            ],
        }
        expect(computeCheckState(node, ['c1'], fields)).toBe('indeterminate')
        expect(computeCheckState(node, ['c1', 'c2'], fields)).toBe('checked')
        expect(computeCheckState(node, [], fields)).toBe('unchecked')
    })

    it('getDescendantKeys returns all nested keys', () => {
        const node = simpleData[0]
        const keys = getDescendantKeys(node, fields)
        expect(keys).toContain('1-1')
        expect(keys).toContain('1-2')
        expect(keys).not.toContain('1')
    })
})

// ---------------------------------------------------------------------------
// BTree component tests
// ---------------------------------------------------------------------------

describe('BTree', () => {
    it('is called', () => {
        const wrapper = shallowMount(BTree, { props: { data: simpleData } })
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTree')
    })

    it('renders correctly', () => {
        const wrapper = shallowMount(BTree, { props: { data: simpleData } })
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('renders a role=tree list', () => {
        const wrapper = shallowMount(BTree, { props: { data: simpleData } })
        expect(wrapper.attributes('role')).toBe('tree')
    })

    it('renders empty slot when data is empty', () => {
        const wrapper = mount(BTree, {
            props: { data: [] },
            slots: { empty: '<span class="custom-empty">Nothing here</span>' },
        })
        expect(wrapper.find('.custom-empty').exists()).toBe(true)
    })

    it('applies aria-multiselectable for multiple mode', () => {
        const wrapper = shallowMount(BTree, {
            props: { data: simpleData, selectionMode: 'multiple' },
        })
        expect(wrapper.attributes('aria-multiselectable')).toBe('true')
    })

    it('does not set aria-multiselectable for single mode', () => {
        const wrapper = shallowMount(BTree, {
            props: { data: simpleData, selectionMode: 'single' },
        })
        expect(wrapper.attributes('aria-multiselectable')).toBeUndefined()
    })
})

// ---------------------------------------------------------------------------
// BTree + BTreeNode integration tests
// ---------------------------------------------------------------------------

describe('BTree integration', () => {
    let wrapper: ReturnType<typeof mount>

    beforeEach(() => {
        wrapper = mount(BTree, { props: { data: simpleData } })
    })

    it('renders top-level nodes', () => {
        const items = wrapper.findAll('[role="treeitem"]')
        // At least 2 top-level nodes visible (children start collapsed)
        expect(items.length).toBeGreaterThanOrEqual(2)
    })

    it('sets aria-level on nodes', () => {
        const items = wrapper.findAll('[role="treeitem"]')
        expect(items[0].attributes('aria-level')).toBe('1')
    })

    it('sets aria-setsize and aria-posinset', () => {
        const items = wrapper.findAll('[role="treeitem"]')
        expect(items[0].attributes('aria-setsize')).toBe('2')
        expect(items[0].attributes('aria-posinset')).toBe('1')
        expect(items[1].attributes('aria-posinset')).toBe('2')
    })

    it('starts with nodes collapsed (aria-expanded=false)', () => {
        const items = wrapper.findAll('[role="treeitem"]')
        expect(items[0].attributes('aria-expanded')).toBe('false')
    })

    it('expands a node on click and reveals children', async () => {
        const items = wrapper.findAll('[role="treeitem"]')
        await items[0].trigger('click')
        await wrapper.vm.$nextTick()
        const updated = wrapper.findAll('[role="treeitem"]')
        expect(updated.length).toBeGreaterThan(2)
        expect(items[0].attributes('aria-expanded')).toBe('true')
    })

    it('emits expand event when expanding', async () => {
        const items = wrapper.findAll('[role="treeitem"]')
        await items[0].trigger('click')
        expect(wrapper.emitted('expand')).toBeTruthy()
        expect(wrapper.emitted('expand')![0][1]).toBe('1')
    })

    it('emits collapse event when collapsing', async () => {
        const items = wrapper.findAll('[role="treeitem"]')
        await items[0].trigger('click')
        await items[0].trigger('click')
        expect(wrapper.emitted('collapse')).toBeTruthy()
    })

    it('emits update:expandedKeys', async () => {
        await wrapper.findAll('[role="treeitem"]')[0].trigger('click')
        expect(wrapper.emitted('update:expandedKeys')).toBeTruthy()
        expect(wrapper.emitted('update:expandedKeys')![0][0]).toContain('1')
    })
})

// ---------------------------------------------------------------------------
// Field mapping tests
// ---------------------------------------------------------------------------

describe('BTree field mapping', () => {
    it('renders nodes using custom field names', () => {
        const data = [{ key: 'a', name: 'Alpha', kids: [{ key: 'b', name: 'Beta' }] }]
        const wrapper = mount(BTree, {
            props: {
                data,
                fields: { label: 'name', children: 'kids', id: 'key' },
            },
        })
        expect(wrapper.text()).toContain('Alpha')
    })

    it('expands correctly with custom children field', async () => {
        const data = [{ key: 'a', name: 'Alpha', kids: [{ key: 'b', name: 'Beta', isLeaf: true }] }]
        const wrapper = mount(BTree, {
            props: { data, fields: { label: 'name', children: 'kids', id: 'key' } },
        })
        const node = wrapper.find('[role="treeitem"]')
        await node.trigger('click')
        await wrapper.vm.$nextTick()
        expect(wrapper.text()).toContain('Beta')
    })
})

// ---------------------------------------------------------------------------
// Selection tests
// ---------------------------------------------------------------------------

describe('BTree selection', () => {
    it('single mode: emits update:selected on click', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'single' },
        })
        await wrapper.findAll('[role="treeitem"]')[0].trigger('click')
        expect(wrapper.emitted('update:selected')).toBeTruthy()
        expect(wrapper.emitted('update:selected')![0][0]).toBe('1')
    })

    it('single mode: deselects on second click', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'single', selected: '1' },
        })
        const item = wrapper.findAll('[role="treeitem"]')[0]
        await item.trigger('click')
        const emitted = wrapper.emitted('update:selected')!
        expect(emitted[emitted.length - 1][0]).toBeNull()
    })

    it('multiple mode: emits array', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'multiple' },
        })
        const items = wrapper.findAll('[role="treeitem"]')
        await items[0].trigger('click')
        await items[1].trigger('click')
        const emitted = wrapper.emitted('update:selected')!
        const last = emitted[emitted.length - 1][0] as unknown[]
        expect(last).toContain('1')
        expect(last).toContain('2')
    })
})

// ---------------------------------------------------------------------------
// Checkbox / tri-state tests
// ---------------------------------------------------------------------------

describe('BTree checkbox mode', () => {
    it('checking a parent checks all descendants', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'checkbox' },
        })
        const nodes = wrapper.findAll('[role="treeitem"]')
        await nodes[0].trigger('click')
        const emitted = wrapper.emitted('update:checkedKeys')!
        const keys = emitted[emitted.length - 1][0] as unknown[]
        expect(keys).toContain('1')
        expect(keys).toContain('1-1')
        expect(keys).toContain('1-2')
    })

    it('aria-checked is "mixed" for indeterminate parent', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'checkbox', checkedKeys: ['1-1'] },
        })
        const parent = wrapper.findAll('[role="treeitem"]')[0]
        expect(parent.attributes('aria-checked')).toBe('mixed')
    })

    it('aria-checked is true when fully checked', () => {
        const wrapper = mount(BTree, {
            props: {
                data: simpleData,
                selectionMode: 'checkbox',
                checkedKeys: ['1', '1-1', '1-2'],
            },
        })
        const parent = wrapper.findAll('[role="treeitem"]')[0]
        expect(parent.attributes('aria-checked')).toBe('true')
    })
})

// ---------------------------------------------------------------------------
// Lazy load tests
// ---------------------------------------------------------------------------

describe('BTree checkbox and keyboard', () => {
    // ids are often numbers
    const data = [
        { id: 1, label: 'A', children: [{ id: 2, label: 'A1', isLeaf: true }] },
        { id: 3, label: 'B', isLeaf: true },
    ]
    const mountTree = (props: object = {}) =>
        mount(BTree, { props: { data, ...props }, attachTo: document.body })

    it.each([part('checkbox.check'), 'input'])(
        'toggles once when "%s" is clicked',
        async (selector) => {
            const wrapper = mountTree({ selectionMode: 'checkbox' })
            const node = wrapper.find('[role="treeitem"]')

            node.find<HTMLElement>(selector).element.click()
            await wrapper.vm.$nextTick()
            expect(wrapper.emitted()['update:checkedKeys']).toEqual([[[1, 2]]])
            expect(node.attributes('aria-checked')).toBe('true')

            node.find<HTMLElement>(selector).element.click()
            await wrapper.vm.$nextTick()
            expect(node.attributes('aria-checked')).toBe('false')
            expect(node.attributes('aria-expanded')).toBe('false')
            wrapper.unmount()
        },
    )

    it.each(['Enter', ' '])('toggles only its own node with "%s"', async (key) => {
        const wrapper = mountTree({ selectionMode: 'checkbox' })
        const input = wrapper.find('[data-node-key="3"] input')

        await input.trigger('keydown', { key })

        expect(wrapper.emitted()['update:checkedKeys']).toEqual([[[3]]])
        wrapper.unmount()
    })

    it('checks a parent with Space without expanding or collapsing it', async () => {
        const wrapper = mountTree({ selectionMode: 'checkbox' })
        const node = wrapper.find('[data-node-key="1"]')
        for (const [expanded, checked] of [
            ['false', 'true'],
            ['true', 'false'],
        ]) {
            if (expanded === 'true') await node.trigger('keydown', { key: 'ArrowRight' })
            node.element.dispatchEvent(new FocusEvent('focus'))
            await node.trigger('keydown', { key: ' ' })
            expect(node.attributes('aria-checked')).toBe(checked)
            expect(node.attributes('aria-expanded')).toBe(expanded)
        }
        expect(wrapper.emitted('node-click')).toBeUndefined()

        // Enter does both, as a click on the name
        await node.trigger('keydown', { key: 'Enter' })
        expect(node.attributes('aria-checked')).toBe('true')
        expect(node.attributes('aria-expanded')).toBe('false')
        expect(wrapper.emitted('node-click')).toHaveLength(1)
        wrapper.unmount()
    })

    it('does not check a disabled node with Space', async () => {
        const wrapper = mountTree({
            data: [{ id: 1, label: 'A', disabled: true }],
            selectionMode: 'checkbox',
        })
        await wrapper.find('[role="treeitem"]').trigger('keydown', { key: ' ' })
        expect(wrapper.emitted('update:checkedKeys')).toBeUndefined()
        wrapper.unmount()
    })

    it('selects and expands with Space without checkboxes', async () => {
        const wrapper = mountTree({ selectionMode: 'single' })
        const node = wrapper.find('[data-node-key="1"]')
        await node.trigger('keydown', { key: ' ' })
        expect(node.attributes('aria-selected')).toBe('true')
        expect(node.attributes('aria-expanded')).toBe('true')
        expect(wrapper.emitted('node-click')).toHaveLength(1)
        wrapper.unmount()
    })

    it('leaves the state to the node and hides its checkbox', async () => {
        const wrapper = mountTree()
        await wrapper.setProps({ selectionMode: 'checkbox', checkedKeys: [3] })
        const node = wrapper.find('[data-node-key="3"]')
        const input = node.find('input').element
        expect(node.attributes('aria-checked')).toBe('true')
        expect(input.closest('[aria-hidden="true"]')).not.toBeNull()
        expect(input.tabIndex).toBe(-1)
        wrapper.unmount()
    })

    it('moves on from the node whose checkbox has the focus', async () => {
        const wrapper = mountTree({ selectionMode: 'checkbox' })
        const input = wrapper.find<HTMLElement>('[data-node-key="3"] input')
        input.element.focus()

        await input.trigger('keydown', { key: 'ArrowUp' })

        expect(document.activeElement).toBe(wrapper.find('[data-node-key="1"]').element)
        wrapper.unmount()
    })

    it('expands and collapses nodes with numeric ids', async () => {
        const wrapper = mountTree()
        const node = wrapper.find('[role="treeitem"]')

        await node.trigger('keydown', { key: 'ArrowRight' })
        expect(node.attributes('aria-expanded')).toBe('true')
        expect(wrapper.emitted()['update:expandedKeys']).toEqual([[[1]]])

        await node.trigger('keydown', { key: 'ArrowLeft' })
        expect(node.attributes('aria-expanded')).toBe('false')
        wrapper.unmount()
    })
})

describe('BTree lazy loading', () => {
    it('shows expand toggle for lazy leaf-less node', () => {
        const roots = [{ id: 'root', label: 'Root' }]
        const wrapper = mount(BTree, {
            props: { data: roots, lazy: true, load: vi.fn() },
        })
        const toggle = wrapper.find('.b-tree-node-toggle')
        expect(toggle.exists()).toBe(true)
    })

    it('calls load when node is expanded', async () => {
        const load = vi.fn().mockResolvedValue([{ id: 'child', label: 'Child', isLeaf: true }])
        const roots = [{ id: 'root', label: 'Root' }]
        const wrapper = mount(BTree, { props: { data: roots, lazy: true, load } })
        await wrapper.find('[role="treeitem"]').trigger('click')
        expect(load).toHaveBeenCalledTimes(1)
        expect(load).toHaveBeenCalledWith(roots[0])
    })

    it('renders lazy children after load resolves', async () => {
        const load = vi.fn().mockResolvedValue([{ id: 'c1', label: 'Lazy Child', isLeaf: true }])
        const roots = [{ id: 'root', label: 'Root' }]
        const wrapper = mount(BTree, { props: { data: roots, lazy: true, load } })
        await wrapper.find('[role="treeitem"]').trigger('click')
        await wrapper.vm.$nextTick()
        await wrapper.vm.$nextTick()
        expect(wrapper.text()).toContain('Lazy Child')
    })

    it('emits load-error on rejected load without crashing', async () => {
        const err = new Error('network failure')
        const load = vi.fn().mockRejectedValue(err)
        const roots = [{ id: 'root', label: 'Root' }]
        const wrapper = mount(BTree, { props: { data: roots, lazy: true, load } })
        await wrapper.find('[role="treeitem"]').trigger('click')
        await wrapper.vm.$nextTick()
        await wrapper.vm.$nextTick()
        expect(wrapper.emitted('load-error')).toBeTruthy()
        // Other nodes still rendered
        expect(wrapper.find('[role="treeitem"]').exists()).toBe(true)
    })
})

describe('BTree lazy loading with checkboxes', () => {
    const lazyNodes: Record<string, TreeNodeData[]> = {
        root: [
            { id: 'folder', label: 'Folder' },
            { id: 'file', label: 'File', isLeaf: true },
            { id: 'locked', label: 'Locked', isLeaf: true, disabled: true },
        ],
        folder: [
            { id: 'inner', label: 'Inner', isLeaf: true },
            { id: 'other', label: 'Other', isLeaf: true },
        ],
    }
    const mountTree = (props: object = {}) => {
        const wrapper = mount(BTree, {
            // the browser checks only checkboxes that are on the page
            attachTo: document.body,
            props: {
                data: [{ id: 'root', label: 'Root' }],
                lazy: true,
                load: async (node: TreeNodeData) => lazyNodes[node.id as string],
                selectionMode: 'checkbox',
                ...props,
            },
        })
        onTestFinished(() => wrapper.unmount())
        return wrapper
    }
    type Tree = ReturnType<typeof mountTree>
    const toggle = async (wrapper: Tree, key: string) => {
        await wrapper.find(`[data-node-key="${key}"] .b-tree-node-toggle`).trigger('click')
        await flushPromises()
    }
    const check = (wrapper: Tree, key: string) =>
        wrapper.find(`[data-node-key="${key}"] input`).trigger('click')
    const state = (wrapper: Tree, key: string) =>
        wrapper.find(`[data-node-key="${key}"]`).attributes('aria-checked')
    const lastKeys = (wrapper: Tree) =>
        wrapper.emitted<unknown[][]>('update:checkedKeys')?.slice(-1)[0]

    it('checks and unchecks the loaded children with their parent', async () => {
        const wrapper = mountTree()
        await toggle(wrapper, 'root')
        await toggle(wrapper, 'folder')
        expect(wrapper.emitted('update:checkedKeys')).toBeUndefined()

        await check(wrapper, 'root')
        // like without `lazy`, also the disabled one
        expect(lastKeys(wrapper)).toEqual([['root', 'folder', 'inner', 'other', 'file', 'locked']])
        expect(state(wrapper, 'inner')).toBe('true')

        await check(wrapper, 'root')
        expect(lastKeys(wrapper)).toEqual([[]])
        expect(state(wrapper, 'inner')).toBe('false')
    })

    it('derives the state of a parent from its loaded children', async () => {
        const wrapper = mountTree()
        await toggle(wrapper, 'root')
        await toggle(wrapper, 'folder')

        await check(wrapper, 'inner')
        expect(state(wrapper, 'folder')).toBe('mixed')
        expect(state(wrapper, 'root')).toBe('mixed')

        await check(wrapper, 'other')
        expect(state(wrapper, 'folder')).toBe('true')
        expect(state(wrapper, 'root')).toBe('mixed')

        // a half-checked parent becomes checked
        await check(wrapper, 'root')
        expect(state(wrapper, 'root')).toBe('true')
        expect(wrapper.emitted('check')?.slice(-1)[0].slice(1)).toEqual([true, true])
    })

    it('checks children that load while their parent is checked', async () => {
        const wrapper = mountTree()
        await check(wrapper, 'root')
        expect(lastKeys(wrapper)).toEqual([['root']])

        await toggle(wrapper, 'root')
        expect(lastKeys(wrapper)).toEqual([['root', 'folder', 'file', 'locked']])
        expect(state(wrapper, 'root')).toBe('true')
        expect(state(wrapper, 'file')).toBe('true')

        await toggle(wrapper, 'folder')
        expect(state(wrapper, 'inner')).toBe('true')
        // only the user checks a checkbox
        expect(wrapper.emitted('check')).toHaveLength(1)
    })

    it('uses the state that the parent has when the children arrive', async () => {
        let resolve: (children: TreeNodeData[]) => void = () => {}
        const load = () => new Promise<TreeNodeData[]>((done) => (resolve = done))
        const wrapper = mountTree({ load })
        await check(wrapper, 'root')
        await toggle(wrapper, 'root')
        await check(wrapper, 'root')
        resolve(lazyNodes.root)
        await flushPromises()
        expect(lastKeys(wrapper)).toEqual([[]])
        expect(state(wrapper, 'file')).toBe('false')
    })

    it('keeps a stored choice between the children of a checked key', async () => {
        // the key of a parent stays when one of its children is unchecked
        const wrapper = mountTree({ checkedKeys: ['root', 'file'] })
        await toggle(wrapper, 'root')
        expect(wrapper.emitted('update:checkedKeys')).toBeUndefined()
        expect(state(wrapper, 'root')).toBe('mixed')
        expect(state(wrapper, 'file')).toBe('true')
        expect(state(wrapper, 'folder')).toBe('false')
    })

    it('stays checked when no children arrive', async () => {
        const wrapper = mountTree({ load: async () => [], checkedKeys: ['root'] })
        await toggle(wrapper, 'root')
        expect(wrapper.emitted('update:checkedKeys')).toBeUndefined()
        expect(state(wrapper, 'root')).toBe('true')
    })
})

describe('BTree icons', () => {
    /** The names of the icons of a closed, an open, a loading and a failed node, and a leaf. */
    const iconsWith = async (options: object) => {
        const wrapper = mount(BTree, {
            props: {
                data: [
                    { id: 'closed' },
                    { id: 'open', children: [{ id: 'leaf', isLeaf: true }] },
                    { id: 'loading' },
                    { id: 'failed' },
                ],
                expandedKeys: ['open'],
                lazy: true,
                load: ({ id }: TreeNodeData) =>
                    id === 'failed' ? Promise.reject(new Error()) : new Promise(() => {}),
            },
            global: { plugins: [[BuefyOptions, options]] },
        })
        await wrapper.find('[data-node-key="loading"] .b-tree-node-toggle').trigger('click')
        await wrapper.find('[data-node-key="failed"] .b-tree-node-toggle').trigger('click')
        await flushPromises()
        return [
            ...new Set(
                wrapper
                    .findAll(`${anyPart('tree.toggle-icon', 'tree.icon', 'tree.error-icon')} i`)
                    .map((icon) => icon.classes()[1]),
            ),
        ]
    }

    it('keeps the names of Material Design Icons', async () => {
        expect(await iconsWith({})).toEqual([
            'mdi-menu-right',
            'mdi-folder-outline',
            'mdi-menu-down',
            'mdi-folder-open-outline',
            'mdi-file-outline',
            'mdi-loading',
            'mdi-alert-circle-outline',
        ])
    })

    it.each(['fa', 'fas', 'far', 'fal', 'fa-solid'])(
        'uses the names of Font Awesome with "%s"',
        async (defaultIconPack) => {
            expect(await iconsWith({ defaultIconPack })).toEqual([
                'fa-caret-right',
                'fa-folder',
                'fa-caret-down',
                'fa-folder-open',
                'fa-file',
                'fa-spinner',
                'fa-exclamation-circle',
            ])
        },
    )

    it('uses the names that a custom pack sets', async () => {
        const internalIcons = { 'menu-right': 'right' }
        const customIconPacks = { own: { iconPrefix: 'own-', sizes: {}, internalIcons } }
        const icons = await iconsWith({ defaultIconPack: 'own', customIconPacks })
        expect(icons).toContain('own-right')
        expect(icons).toContain('own-folder-outline')
    })
})

// ---------------------------------------------------------------------------
// Disabled node tests
// ---------------------------------------------------------------------------

describe('BTree disabled nodes', () => {
    it('disabled node does not emit select on click', async () => {
        const data = [{ id: 'a', label: 'A', disabled: true, isLeaf: true }]
        const wrapper = mount(BTree, { props: { data, selectionMode: 'single' } })
        await wrapper.find('[role="treeitem"]').trigger('click')
        expect(wrapper.emitted('update:selected')).toBeFalsy()
    })

    it('disabled node has aria-disabled attribute', () => {
        const data = [{ id: 'a', label: 'A', disabled: true, isLeaf: true }]
        const wrapper = mount(BTree, { props: { data } })
        expect(wrapper.find('[role="treeitem"]').attributes('aria-disabled')).toBe('true')
    })
})

// ---------------------------------------------------------------------------
// defaultExpandAll tests
// ---------------------------------------------------------------------------

describe('BTree defaultExpandAll', () => {
    it('expands all nodes on mount', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, defaultExpandAll: true },
        })
        await wrapper.vm.$nextTick()
        const items = wrapper.findAll('[role="treeitem"]')
        // Should include children from both Root A and Root B
        expect(items.length).toBeGreaterThan(2)
    })

    it('is expanded on a server and right after hydration, without events', async () => {
        const logged = vi.fn()
        vi.spyOn(console, 'warn').mockImplementation(logged)
        vi.spyOn(console, 'error').mockImplementation(logged)
        const emitted = vi.fn()
        const props = {
            data: [
                { key: 1, label: 'A', nodes: [{ key: 2, label: 'B', nodes: [{ key: 3 }] }] },
                { key: 4, label: 'C' },
            ],
            fields: { id: 'key', children: 'nodes' },
            defaultExpandAll: true,
            onExpand: emitted,
            'onUpdate:expandedKeys': emitted,
        }
        const count = (html: string) => html.match(/role="treeitem"/g)!.length
        const host = document.createElement('div')
        host.innerHTML = await renderToString(createSSRApp(BTree, props))
        expect(count(host.innerHTML)).toBe(4)

        const app = createSSRApp(BTree, props)
        app.mount(host)
        expect(count(host.innerHTML)).toBe(4)
        await nextTick()
        expect(count(host.innerHTML)).toBe(4)
        expect(emitted).not.toHaveBeenCalled()
        expect(logged).not.toHaveBeenCalled()
        app.unmount()
        vi.restoreAllMocks()
    })

    it('keeps a collapsed node closed when the data changes', async () => {
        const wrapper = mount(BTree, { props: { data: simpleData, defaultExpandAll: true } })
        await wrapper.vm.$nextTick()
        const count = () => wrapper.findAll('[role="treeitem"]').length
        const before = count()
        await wrapper.find('.b-tree-node-toggle').trigger('click')
        const collapsed = count()
        expect(collapsed).toBeLessThan(before)
        await wrapper.setProps({ data: [...simpleData] })
        expect(count()).toBe(collapsed)
    })
})

// ---------------------------------------------------------------------------
// Scoped slot tests
// ---------------------------------------------------------------------------

describe('BTree scoped slot', () => {
    it('renders custom default slot content', () => {
        const wrapper = mount(BTree, {
            props: { data: [{ id: '1', label: 'Hello', isLeaf: true }] },
            slots: {
                default: '<span class="custom">CUSTOM</span>',
            },
        })
        expect(wrapper.find('.custom').exists()).toBe(true)
        expect(wrapper.find('.custom').text()).toBe('CUSTOM')
    })
})

// ---------------------------------------------------------------------------
// BTreeNode direct tests
// ---------------------------------------------------------------------------

describe('BTreeNode', () => {
    function mountNode(nodeData: TreeNodeData, treeProps: object = {}) {
        const tree = mount(BTree, {
            props: { data: [nodeData], ...treeProps },
        })
        return tree.findComponent(BTreeNode)
    }

    it('renders node label', () => {
        const node = mountNode({ id: '1', label: 'Test', isLeaf: true })
        expect(node.text()).toContain('Test')
    })

    it('leaf node has no aria-expanded', () => {
        const node = mountNode({ id: '1', label: 'Leaf', isLeaf: true })
        expect(node.attributes('aria-expanded')).toBeUndefined()
    })

    it('non-leaf node has aria-expanded', () => {
        const node = mountNode({
            id: '1',
            label: 'Parent',
            children: [{ id: '1-1', label: 'Child', isLeaf: true }],
        })
        expect(node.attributes('aria-expanded')).toBeDefined()
    })
})

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------

describe('BTree keyboard', () => {
    let wrapper: VueWrapper

    const mountTree = (props: object = {}) => {
        wrapper = mount(BTree, {
            props: { data: simpleData, ...props },
            attachTo: document.body,
        })
        wrapper.find<HTMLElement>('[role="treeitem"]').element.focus()
    }
    const press = async (key: string) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        document.activeElement!.dispatchEvent(event)
        await wrapper.vm.$nextTick()
        return event
    }
    const focused = () => document.activeElement!.getAttribute('data-node-key')

    afterEach(() => wrapper.unmount())

    it('moves between the visible nodes and stops at both ends', async () => {
        mountTree({ expandedKeys: ['1'] })

        const order = []
        for (const key of ['ArrowUp', 'ArrowDown', 'ArrowDown', 'End', 'ArrowDown', 'ArrowUp']) {
            expect((await press(key)).defaultPrevented).toBe(true)
            order.push(focused())
        }
        expect(order).toEqual(['1', '1-1', '1-2', '2', '2', '1-2'])

        await press('Home')
        expect(focused()).toBe('1')
    })

    it('expands with the right arrow, then moves to the first child', async () => {
        mountTree()

        await press('ArrowRight')
        expect(document.activeElement!.getAttribute('aria-expanded')).toBe('true')
        expect(focused()).toBe('1')

        await press('ArrowRight')
        expect(focused()).toBe('1-1')
    })

    it('moves to the parent with the left arrow, then collapses it', async () => {
        mountTree({ expandedKeys: ['1'] })
        await press('ArrowDown')
        await press('ArrowDown')
        expect(focused()).toBe('1-2')

        await press('ArrowLeft')
        expect(focused()).toBe('1')
        expect(document.activeElement!.getAttribute('aria-expanded')).toBe('true')

        await press('ArrowLeft')
        expect(document.activeElement!.getAttribute('aria-expanded')).toBe('false')
    })

    it.each(['Enter', ' '])('selects the focused node with "%s"', async (key) => {
        mountTree({ selectionMode: 'single', expandOnClickNode: false })
        await press('ArrowDown')

        await press(key)

        expect(wrapper.emitted()['update:selected']).toEqual([['2']])
    })

    describe('with a control in a node', () => {
        const mountControl = (control: string, props: object = {}) => {
            wrapper = mount(
                {
                    template: `<b-tree v-bind="props"><template #default="{ data }">
                        <b class="name">{{ data.label }}</b>
                        <span v-if="data.id === '1'">${control}</span></template></b-tree>`,
                    data: () => ({
                        props: { data: simpleData, selectionMode: 'single', ...props },
                    }),
                },
                { attachTo: document.body, global: { plugins: [Buefy] } },
            )
            const node = wrapper.find('[data-node-key="1"]')
            const inner = node.find<HTMLElement>(`.control input`)
            ;(inner.exists() ? inner : node.find<HTMLElement>('.control')).element.focus()
            expect(document.activeElement!.closest('.name')).toBeNull()
            expect(document.activeElement).not.toBe(document.body)
        }
        const isUntouched = () => {
            const tree = wrapper.findComponent(BTree)
            return ['node-click', 'update:selected', 'update:expandedKeys', 'update:checkedKeys']
                .map((event) => tree.emitted(event))
                .every((events) => !events)
        }

        it.each([
            '<button class="control">Edit</button>',
            '<a class="control" href="#edit">Edit</a>',
            '<input class="control">',
            '<input class="control" type="checkbox">',
            '<select class="control"><option>A</option></select>',
            '<textarea class="control"></textarea>',
            '<p class="control" contenteditable="true" tabindex="0">Text</p>',
            '<b-button class="control">Edit</b-button>',
            '<b-input class="control" />',
        ])('leaves Enter and Space to %s', async (control) => {
            mountControl(control)
            for (const key of ['Enter', ' ']) {
                expect((await press(key)).defaultPrevented).toBe(false)
            }
            expect(isUntouched()).toBe(true)
        })

        it.each([
            '<input class="control">',
            '<input class="control" type="number">',
            '<input class="control" type="radio">',
            '<select class="control"><option>A</option></select>',
            '<textarea class="control"></textarea>',
        ])('leaves the arrow keys, Home and End to %s', async (control) => {
            mountControl(control)
            const { activeElement } = document
            const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']
            for (const key of keys) {
                expect((await press(key)).defaultPrevented).toBe(false)
                expect(document.activeElement).toBe(activeElement)
            }
            expect(isUntouched()).toBe(true)
        })

        it.each([
            '<button class="control">Edit</button>',
            '<a class="control" href="#edit">Edit</a>',
            '<input class="control" type="checkbox">',
        ])('moves on from %s with the arrow keys', async (control) => {
            mountControl(control)
            expect((await press('ArrowDown')).defaultPrevented).toBe(true)
            expect(focused()).toBe('2')
        })

        describe('that is disabled', () => {
            const disabled = {
                data: [
                    {
                        id: '1',
                        label: 'A',
                        disabled: true,
                        children: [{ id: '1-1', label: 'B' }],
                    },
                    { id: '2', label: 'C' },
                ],
                expandedKeys: ['1'],
            }

            it.each([
                '<button class="control">Edit</button>',
                '<a class="control" href="#edit">Edit</a>',
                '<input class="control" type="checkbox">',
                '<select class="control"><option>A</option></select>',
            ])('keeps Enter and Space from %s', async (control) => {
                mountControl(control, disabled)
                for (const key of ['Enter', ' ']) {
                    expect((await press(key)).defaultPrevented).toBe(true)
                }
                expect(isUntouched()).toBe(true)
                await press('ArrowDown')
                expect(focused()).toBe('1-1')
            })

            it('leaves all keys to a text field', async () => {
                mountControl('<input class="control">', disabled)
                for (const key of ['Enter', ' ', 'ArrowDown']) {
                    expect((await press(key)).defaultPrevented).toBe(false)
                }
                expect(isUntouched()).toBe(true)
            })
        })

        it('still chooses the node with a key from its text', async () => {
            // tests of apps send keys to any element
            mountControl('<button class="control">Edit</button>')
            await wrapper.find('.name').trigger('keydown', { key: 'Enter' })
            expect(wrapper.findComponent(BTree).emitted('node-click')).toHaveLength(1)
        })

        it('keeps the keys of its own checkbox', async () => {
            mountControl('<button class="control">Edit</button>', { selectionMode: 'checkbox' })
            const node = wrapper.find('[data-node-key="1"]')
            node.find<HTMLElement>('.b-tree-node-checkbox input').element.focus()
            await press(' ')
            expect(node.attributes('aria-checked')).toBe('true')
            await press('ArrowDown')
            expect(focused()).toBe('2')
        })
    })

    it('leaves other keys alone', async () => {
        mountTree()

        expect((await press('Tab')).defaultPrevented).toBe(false)
    })

    it('ignores keys when there are no nodes', async () => {
        wrapper = mount(BTree, { props: { data: [] } })
        const event = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true })

        wrapper.element.dispatchEvent(event)

        expect(event.defaultPrevented).toBe(false)
    })
})

describe('BTree controlled props', () => {
    it('follows expanded-keys, checked-keys and selected', async () => {
        const wrapper = mount(BTree, { props: { data: simpleData, selectionMode: 'single' } })
        const node = (key: string) => wrapper.find(`[data-node-key="${key}"]`)

        await wrapper.setProps({ expandedKeys: ['1'], selected: '1-2' })
        expect(node('1-2').attributes('aria-selected')).toBe('true')
        expect(node('1-1').attributes('aria-selected')).toBe('false')

        await wrapper.setProps({ selectionMode: 'multiple', selected: ['1-1', '2'] })
        expect(wrapper.findAll('[aria-selected="true"]')).toHaveLength(2)

        await wrapper.setProps({ selected: null })
        expect(wrapper.findAll('[aria-selected="true"]')).toHaveLength(0)

        await wrapper.setProps({ selectionMode: 'checkbox', checkedKeys: ['1-1'] })
        expect(node('1').attributes('aria-checked')).toBe('mixed')
    })

    it('removes a node from a multiple selection on the second click', async () => {
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'multiple', selected: ['1', '2'] },
        })

        await wrapper.find('[data-node-key="1"]').trigger('click')

        expect(wrapper.emitted()['update:selected']).toEqual([[['2']]])
    })

    describe('filter', () => {
        const nodes = [
            {
                id: 1,
                label: 'Fruit',
                children: [
                    { id: 2, label: 'Apple' },
                    { id: 3, label: 'Banana', children: [{ id: 4, label: 'Green apple' }] },
                    { id: 5, label: 'Cherry' },
                ],
            },
            { id: 6, label: 'Vegetable', children: [{ id: 7, label: 'Leek' }] },
        ]
        const mountTree = (props: object = {}) =>
            mount(BTree, {
                props: { data: nodes, expandedKeys: [1, 3, 6], ...props },
                attachTo: document.body,
            })
        type TreeWrapper = ReturnType<typeof mountTree>
        const labels = (tree: TreeWrapper) =>
            tree.findAll('.b-tree-node-label').map((label) => label.text())
        const tabStops = (tree: TreeWrapper) =>
            tree
                .findAll('[role="treeitem"][tabindex="0"]')
                .map((item) => item.attributes('data-node-key'))

        it.each([
            ['a text', 'APPLE'],
            ['a function', (node: Record<string, unknown>) => /apple/i.test(node.label as string)],
        ])('should only show matches and their ancestors with %s', async (_, filter) => {
            const tree = mountTree()
            expect(labels(tree)).toHaveLength(7)

            await tree.setProps({ filter })
            expect(labels(tree)).toEqual(['Fruit', 'Apple', 'Banana', 'Green apple'])
            const banana = tree.get('[data-node-key="3"]')
            expect(banana.attributes('aria-setsize')).toBe('2')
            expect(banana.attributes('aria-posinset')).toBe('2')

            await tree.setProps({ filter: '' })
            expect(labels(tree)).toHaveLength(7)
            tree.unmount()
        })

        it('should work with keys that every object has', async () => {
            const load = () => Promise.resolve([{ id: 'toString', label: 'Child', isLeaf: true }])
            const tree = mountTree({
                data: [
                    { id: 'constructor', label: 'Parent' },
                    { id: 'valueOf', label: 'Other' },
                ],
                expandedKeys: [],
                lazy: true,
                load,
                filter: 'parent',
            })
            expect(labels(tree)).toEqual(['Parent'])

            await tree.setProps({ filter: '' })
            await tree.get('.b-tree-node-toggle').trigger('click')
            await flushPromises()
            await tree.setProps({ filter: 'child' })
            expect(labels(tree)).toEqual(['Parent', 'Child'])
            tree.unmount()
        })

        it('should not offer to expand a node whose children are hidden', async () => {
            const tree = mountTree({ filter: 'veg' })
            expect(labels(tree)).toEqual(['Vegetable'])
            expect(tree.get('[data-node-key="6"]').attributes('aria-expanded')).toBeUndefined()

            // it would be collapsed after clearing the filter
            await tree.get('[data-node-key="6"]').trigger('click')
            expect(tree.emitted('node-click')).toHaveLength(1)
            expect(tree.emitted('collapse')).toBeUndefined()
            tree.unmount()
        })

        it('should keep ancestors of loaded children', async () => {
            const load = () => Promise.resolve([{ id: 8, label: 'Child', isLeaf: true }])
            const tree = mountTree({
                data: [{ id: 1, label: 'Parent' }],
                expandedKeys: [],
                lazy: true,
                load,
            })
            await tree.get('.b-tree-node-toggle').trigger('click')
            await flushPromises()
            await tree.setProps({ filter: 'child' })
            expect(labels(tree)).toEqual(['Parent', 'Child'])

            await tree.setProps({ filter: 'parent' })
            expect(labels(tree)).toEqual(['Parent'])
            const parent = tree.get('[data-node-key="1"]')
            expect(parent.attributes('aria-expanded')).toBeUndefined()
            tree.unmount()
        })

        it('should stay reachable with Tab when the focused node is hidden', async () => {
            const tree = mountTree()
            await tree.get('[data-node-key="5"]').trigger('focus')
            expect(tabStops(tree)).toEqual(['5'])

            await tree.setProps({ filter: 'leek' })
            await tree.vm.$nextTick()
            expect(tabStops(tree)).toEqual(['6'])
            tree.unmount()
        })
    })

    it('should not expand a leaf on click', async () => {
        const load = vi.fn(() => Promise.resolve([]))
        const plain = mount(BTree, { props: { data: [{ id: 1, label: 'Leaf' }] } })
        await plain.get('[role="treeitem"]').trigger('click')
        expect(plain.emitted('node-click')).toHaveLength(1)
        expect(plain.emitted('expand')).toBeUndefined()
        expect(plain.emitted('update:expandedKeys')).toBeUndefined()

        const lazy = mount(BTree, {
            props: { data: [{ id: 1, label: 'Leaf', isLeaf: true }], lazy: true, load },
        })
        await lazy.get('[role="treeitem"]').trigger('click')
        expect(load).not.toHaveBeenCalled()
    })
})

describe('BTree with many nodes (#4760)', () => {
    // 11 nodes for each root
    const createNodes = (roots: number) =>
        Array.from({ length: roots }, (_, r) => ({
            id: `${r}`,
            label: `Root ${r}`,
            children: Array.from({ length: 10 }, (_, c) => ({
                id: `${r}-${c}`,
                label: `Child ${c}`,
            })),
        }))
    const keysOf = (nodes: TreeNodeData[]): unknown[] =>
        nodes.flatMap(({ id, children }) => [id, ...keysOf((children ?? []) as TreeNodeData[])])

    /** How many elements `includes()` and `indexOf()` may look at while `action` runs. */
    const countSearched = async (action: () => unknown) => {
        let count = 0
        const spies = (['includes', 'indexOf'] as const).map((name) => {
            const search = Array.prototype[name]
            return vi.spyOn(Array.prototype, name).mockImplementation(function (
                this: unknown[],
                ...args
            ) {
                count += this.length
                return (search as (...args: unknown[]) => never).apply(this, args)
            })
        })
        await action()
        spies.forEach((spy) => spy.mockRestore())
        return count
    }

    it.each(['single', 'multiple', 'checkbox'] as const)(
        'does not search all keys for each node, with selection mode "%s"',
        async (selectionMode) => {
            const search = (roots: number) =>
                countSearched(async () => {
                    const data = createNodes(roots)
                    const keys = keysOf(data)
                    const wrapper = mount(BTree, {
                        props: {
                            data,
                            selectionMode,
                            expandedKeys: keys,
                            checkedKeys: keys,
                            selected: selectionMode === 'multiple' ? keys : null,
                        },
                    })
                    await nextTick()
                    expect(wrapper.findAll('.b-tree-node')).toHaveLength(roots * 11)
                    wrapper.unmount()
                })
            const few = await search(10)
            // twice as many nodes are twice as much work, not four times
            expect(await search(20)).toBeLessThan(few * 2.2)
        },
    )

    it('finds the state of each node only once', async () => {
        let reads = 0
        const leaf = {
            get id() {
                reads++
                return 'leaf'
            },
            label: 'Leaf',
        }
        const nest = (depth: number): TreeNodeData =>
            depth ? { id: depth, label: `${depth}`, children: [nest(depth - 1)] } : leaf
        const readsWith = async (depth: number) => {
            const wrapper = mount(BTree, {
                props: { data: [nest(depth)], selectionMode: 'checkbox', defaultExpandAll: true },
            })
            reads = 0
            await wrapper.setProps({ checkedKeys: ['leaf'] })
            expect(wrapper.findAll('[aria-checked="true"]')).toHaveLength(depth + 1)
            return reads
        }
        // before, each parent looked at everything below it
        expect(await readsWith(12)).toBe(await readsWith(2))
    })

    it('renders only the nodes that a click changes', async () => {
        const updated = vi.fn()
        const wrapper = mount(BTree, {
            props: { data: createNodes(3), selectionMode: 'checkbox', defaultExpandAll: true },
            global: {
                mixins: [
                    {
                        updated() {
                            if (this.$options.name === 'BTreeNode') updated()
                        },
                    },
                ],
            },
        })
        const nodes = wrapper.findAll('.b-tree-node')
        const states = nodes.map(() => 'false')
        await nodes[1].trigger('click')
        states[0] = 'mixed'
        states[1] = 'true'
        expect(nodes.map((node) => node.attributes('aria-checked'))).toEqual(states)
        // The node and its parent. Before 3.4, Vue also renders for a computed value that stays the
        // same, so there it is every node, but only once.
        const [major, minor] = version.split('.').map(Number)
        const comparesComputed = major > 3 || minor >= 4
        expect(updated).toHaveBeenCalledTimes(comparesComputed ? 2 : nodes.length)
    })

    it('uses the children that a node without reactivity has at the click', async () => {
        const children = [{ id: 'a', label: 'A' }]
        const data = markRaw([markRaw({ id: 'root', label: 'Root', children: markRaw(children) })])
        const wrapper = mount(BTree, {
            props: { data, selectionMode: 'checkbox', checkedKeys: ['a'] },
        })
        children.push({ id: 'b', label: 'B' })
        await wrapper.find('.b-tree-node').trigger('click')
        expect(wrapper.emitted('update:checkedKeys')).toEqual([[['a', 'root', 'b']]])
    })

    it('finds the state of a new node without reactivity', async () => {
        const children = markRaw([{ id: 'a', label: 'A' }])
        const wrapper = mount(BTree, {
            props: {
                data: markRaw([markRaw({ id: 'root', label: 'Root', children })]),
                selectionMode: 'checkbox',
                checkedKeys: ['a', 'b'],
                expandedKeys: ['root'],
            },
        })
        children.push({ id: 'b', label: 'B' })
        await wrapper.setProps({ expandedKeys: [] })
        await wrapper.setProps({ expandedKeys: ['root'] })
        expect(wrapper.find('[data-node-key="b"]').attributes('aria-checked')).toBe('true')
    })

    it('follows changes that the app makes to its nodes', async () => {
        const data = reactive<TreeNodeData[]>(createNodes(2))
        const wrapper = mount({
            components: { BTree },
            setup: () => ({ data }),
            template: `<b-tree :data="data" selection-mode="checkbox" default-expand-all :checked-keys="keys" />`,
            data: () => ({ keys: ['0-0', 'new'] }),
        })
        const stateOf = (key: string) =>
            wrapper.find(`[data-node-key="${key}"]`).attributes('aria-checked')
        const children = data[0].children as TreeNodeData[]
        expect(stateOf('0')).toBe('mixed')
        children.splice(1)
        await nextTick()
        expect(stateOf('0')).toBe('true')
        children.push({ id: 'other', label: 'Other' })
        await nextTick()
        expect(stateOf('0')).toBe('mixed')
        expect(stateOf('other')).toBe('false')
        children[1].id = 'new'
        children[1].label = 'New'
        await nextTick()
        expect(stateOf('0')).toBe('true')
        expect(wrapper.find('[data-node-key="new"]').text()).toBe('New')
        data.push({ id: 'last', label: 'Last' })
        await nextTick()
        expect(stateOf('last')).toBe('false')
    })
})

describe('BTree with null for its keys', () => {
    // as Vue passes them, which TypeScript doesn't allow
    const none = null as unknown as undefined
    const mountTree = (props: object) => {
        const errorHandler = vi.fn()
        const wrapper = mount(BTree, {
            props: { data: simpleData, selectionMode: 'checkbox', ...props },
            global: { config: { errorHandler } },
        })
        return { wrapper, errorHandler }
    }

    it.each(['expandedKeys', 'checkedKeys'])('takes %s as empty', async (name) => {
        const { wrapper, errorHandler } = mountTree({ [name]: none })
        const look = () => [
            wrapper.html(),
            ...wrapper.findAll('input').map(({ element }) => element.checked),
        ]
        const empty = look()
        await wrapper.setProps({ [name]: ['1', '2-1'] })
        expect(look()).not.toEqual(empty)
        await wrapper.setProps({ [name]: none })
        expect(look()).toEqual(empty)
        expect(errorHandler).not.toHaveBeenCalled()
    })
})
