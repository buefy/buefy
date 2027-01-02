<template>
    <ul
        ref="rootEl"
        :class="buefyClass('tree', ['b-tree', size])"
        role="tree"
        :aria-label="ariaLabel || undefined"
        :aria-multiselectable="
            selectionMode === 'multiple' || selectionMode === 'checkbox' || undefined
        "
        @keydown="onKeydown">
        <b-tree-node
            v-for="(item, idx) in visibleData"
            :key="resolveKey(item, idx)"
            :data="item"
            :depth="1"
            :setsize="visibleData.length"
            :posinset="idx + 1" />
        <li
            v-if="!data.length"
            :class="buefyClass('tree.empty', 'b-tree-empty')"
            role="presentation">
            <slot name="empty"> {{ buefyTexts.empty }} </slot>
        </li>
    </ul>
</template>

<script lang="ts">
import { defineComponent, toRaw } from 'vue'
import type { PropType } from 'vue'
import { getConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import { textsOf, treeTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import BTreeNode from './TreeNode.vue'
import { isLaidOutRightToLeft } from '../../utils/direction'
import type { BTreeProvide } from './TreeTypes'
import {
    mergeFields,
    getChildren,
    getIsLeaf,
    getNodeKey,
    getDescendantKeys,
    computeCheckState,
    computeCheckStates,
    toKeySet,
    addToChecked,
    removeFromChecked,
    nodeOrDescendantMatches,
} from '../../utils/TreeHelpers'
import type {
    CheckState,
    TreeNodeData,
    TreeFieldMapping,
    SelectionMode,
} from '../../utils/TreeHelpers'

/** What can have the focus in a tree: the nodes, and what an app puts in them. */
const FOCUSABLE =
    '[role="treeitem"], a[href], button, input, select, textarea, summary, audio, video, ' +
    '[contenteditable]:not([contenteditable="false"]), [tabindex]'

/** In these, the arrow keys, Home and End move the cursor or change the value. */
const USES_ARROWS =
    ':read-write, select, textarea, [role="combobox"], input[type="range"], ' +
    'input[type="radio"], audio, video'

/**
 * The button, link, field or other control in a node that a key was pressed in. Null for the
 * nodes of this tree and their checkboxes.
 */
function findControl(event: Event, tree: HTMLElement): Element | null {
    // the target of an event from a web component is only its outer element
    const path = event.composedPath()
    const inside = path.slice(0, path.indexOf(tree)) as Element[]
    const nearest = inside.find(
        // a shadow root is in the path too, and has no matches()
        (el) => el.matches?.(FOCUSABLE) || el === document.activeElement,
    )
    const isOwnPart =
        nearest?.matches('[role="treeitem"], .b-tree-node-checkbox input') &&
        nearest.closest('.b-tree') === tree
    return isOwnPart ? null : (nearest ?? null)
}

export default defineComponent({
    name: 'BTree',

    components: { BTreeNode },

    provide(): { BTree: BTreeProvide } {
        return { BTree: this as unknown as BTreeProvide }
    },

    props: {
        data: {
            type: Array as PropType<TreeNodeData[]>,
            required: true,
        },
        fields: {
            type: Object as PropType<Partial<TreeFieldMapping>>,
            default: () => ({}),
        },
        selectionMode: {
            type: String as PropType<SelectionMode>,
            default: 'none',
        },
        selected: {
            type: [String, Number, Array] as PropType<string | number | unknown[] | null>,
            default: null,
        },
        expandedKeys: {
            type: Array as PropType<unknown[]>,
            default: () => [],
        },
        checkedKeys: {
            type: Array as PropType<unknown[]>,
            default: () => [],
        },
        defaultExpandAll: {
            type: Boolean,
            default: false,
        },
        expandOnClickNode: {
            type: Boolean,
            default: true,
        },
        lazy: {
            type: Boolean,
            default: false,
        },
        load: {
            type: Function as PropType<(node: TreeNodeData) => Promise<TreeNodeData[]>>,
            default: null,
        },
        filter: {
            type: [String, Function] as PropType<string | ((node: TreeNodeData) => boolean)>,
            default: null,
        },
        size: {
            type: String,
            default: undefined,
        },
        ariaLabel: {
            type: String,
            default: undefined,
        },
    },

    emits: [
        'update:selected',
        'update:expandedKeys',
        'update:checkedKeys',
        'select',
        'check',
        'expand',
        'collapse',
        'node-click',
        'load-start',
        'load-error',
    ],

    data() {
        return {
            internalExpandedKeys: this.defaultExpandAll
                ? []
                : ([...(this.expandedKeys ?? [])] as unknown[]),
            internalCheckedKeys: [...(this.checkedKeys ?? [])] as unknown[],
            internalSelected: (this.selectionMode === 'multiple'
                ? Array.isArray(this.selected)
                    ? [...this.selected]
                    : []
                : (this.selected ?? null)) as unknown,
            focusedKey: null as unknown,
            // without a prototype, so a key such as `constructor` isn't found in it
            lazyChildrenCache: Object.create(null) as Record<string, TreeNodeData[]>,
            loadingKeys: [] as unknown[],
            loadErrorKeys: [] as unknown[],
            nodeDataMap: {} as Record<string, TreeNodeData>,
        }
    },

    computed: {
        buefyTexts(): BuefyTexts['tree'] {
            return textsOf(getConfig(this.$.appContext), 'tree', treeTexts)
        },
        resolvedFields(): TreeFieldMapping {
            return mergeFields(this.fields)
        },
        visibleData(): TreeNodeData[] {
            return this.filterNodes(this.data)
        },
        // The nodes read these instead of the arrays. Each of them would search the whole array,
        // and Vue would remember every element for every node.
        expandedKeySet(): Set<unknown> {
            return toKeySet(this.internalExpandedKeys)
        },
        selectedKeySet(): Set<unknown> {
            return toKeySet(
                this.selectionMode === 'multiple' ? (this.internalSelected as unknown[]) : [],
            )
        },
        checkStates(): Map<TreeNodeData, CheckState> {
            return computeCheckStates(
                this.data,
                toKeySet(this.internalCheckedKeys),
                this.resolvedFields,
                this.lazyChildrenCache,
            )
        },
    },

    watch: {
        // apps can pass null, which Vue accepts for every prop
        expandedKeys(val: unknown[] | null) {
            this.internalExpandedKeys = [...(val ?? [])]
        },
        checkedKeys(val: unknown[] | null) {
            this.internalCheckedKeys = [...(val ?? [])]
        },
        selected(val: unknown) {
            if (this.selectionMode === 'multiple') {
                this.internalSelected = Array.isArray(val) ? [...val] : []
            } else {
                this.internalSelected = val
            }
        },
    },

    methods: {
        buefyClass,
        resolveKey(item: TreeNodeData, fallbackIdx: number): string | number | symbol {
            const k = getNodeKey(item, this.resolvedFields)
            return k !== undefined && k !== null ? (k as string | number | symbol) : fallbackIdx
        },

        collectAllKeys(nodes: TreeNodeData[]): unknown[] {
            const keys: unknown[] = []
            for (const node of nodes) {
                const k = getNodeKey(node, this.resolvedFields)
                if (k !== undefined && k !== null) keys.push(k)
                const children = node[this.resolvedFields.children]
                if (Array.isArray(children)) {
                    keys.push(...this.collectAllKeys(children as TreeNodeData[]))
                }
            }
            return keys
        },

        /*
         * Leave out the nodes that neither match the filter nor have a match below them.
         */
        filterNodes(nodes: TreeNodeData[]): TreeNodeData[] {
            const { filter } = this
            if (!filter) return nodes
            return nodes.filter((node) =>
                nodeOrDescendantMatches(node, filter, this.resolvedFields, this.lazyChildrenCache),
            )
        },

        registerNode(key: unknown, nodeData: TreeNodeData): void {
            this.nodeDataMap[String(key)] = nodeData
        },

        unregisterNode(key: unknown): void {
            delete this.nodeDataMap[String(key)]
            // otherwise Tab couldn't reach the tree anymore
            if (this.focusedKey === key) this.focusedKey = null
        },

        toggleExpand(key: unknown, nodeData: TreeNodeData): void {
            const idx = this.internalExpandedKeys.indexOf(key)
            if (idx >= 0) {
                this.internalExpandedKeys.splice(idx, 1)
                this.$emit('collapse', nodeData, key)
            } else {
                this.internalExpandedKeys.push(key)
                this.$emit('expand', nodeData, key)
                if (
                    this.lazy &&
                    key !== null &&
                    key !== undefined &&
                    !this.lazyChildrenCache[String(key)]
                ) {
                    this.loadNode(key, nodeData)
                }
            }
            this.$emit('update:expandedKeys', [...this.internalExpandedKeys])
        },

        async loadNode(key: unknown, nodeData: TreeNodeData): Promise<void> {
            if (!this.load) return
            const fields = this.resolvedFields
            this.loadingKeys = [...this.loadingKeys, key]
            this.$emit('load-start', nodeData, key)
            try {
                const children = await this.load(nodeData)
                // before the children are known, because they decide the state of their parent
                const isChecked =
                    this.selectionMode === 'checkbox' &&
                    computeCheckState(
                        nodeData,
                        this.internalCheckedKeys,
                        fields,
                        this.lazyChildrenCache,
                    ) === 'checked'
                this.lazyChildrenCache = Object.assign(
                    Object.create(null),
                    this.lazyChildrenCache,
                    { [String(key)]: children },
                )
                this.loadingKeys = this.loadingKeys.filter((k) => k !== key)
                this.loadErrorKeys = this.loadErrorKeys.filter((k) => k !== key)
                if (!isChecked) return
                const newKeys = getDescendantKeys(nodeData, fields, this.lazyChildrenCache)
                // The key of a parent stays when one of its children is unchecked. If the app
                // stored such keys, some children are already in them: keep that choice.
                if (!newKeys.length || newKeys.some((k) => this.internalCheckedKeys.includes(k))) {
                    return
                }
                this.internalCheckedKeys = addToChecked(this.internalCheckedKeys, newKeys)
                this.$emit('update:checkedKeys', [...this.internalCheckedKeys])
            } catch (err) {
                this.loadingKeys = this.loadingKeys.filter((k) => k !== key)
                this.loadErrorKeys = [...this.loadErrorKeys, key]
                this.$emit('load-error', nodeData, key, err)
            }
        },

        /**
         * For rendering only. An action works out the state again, because Vue doesn't notice
         * changes to nodes that aren't reactive.
         */
        getCheckState(nodeData: TreeNodeData): CheckState {
            return (
                this.checkStates.get(toRaw(nodeData)) ??
                // a node that isn't reactive may be newer than the states
                computeCheckState(
                    nodeData,
                    this.internalCheckedKeys,
                    this.resolvedFields,
                    this.lazyChildrenCache,
                )
            )
        },

        toggleCheck(key: unknown, nodeData: TreeNodeData): void {
            const fields = this.resolvedFields
            const descendantKeys = getDescendantKeys(nodeData, fields, this.lazyChildrenCache)
            const currentState = computeCheckState(
                nodeData,
                this.internalCheckedKeys,
                fields,
                this.lazyChildrenCache,
            )
            let newKeys: unknown[]
            if (currentState === 'checked') {
                newKeys = removeFromChecked(this.internalCheckedKeys, [key, ...descendantKeys])
            } else {
                newKeys = addToChecked(this.internalCheckedKeys, [key, ...descendantKeys])
            }
            this.internalCheckedKeys = newKeys
            this.$emit('update:checkedKeys', [...newKeys])
            this.$emit('check', nodeData, newKeys.includes(key), currentState === 'indeterminate')
        },

        handleSelect(key: unknown, nodeData: TreeNodeData): void {
            if (this.selectionMode === 'single') {
                this.internalSelected = this.internalSelected === key ? null : key
                this.$emit('update:selected', this.internalSelected)
                this.$emit('select', nodeData, key)
            } else if (this.selectionMode === 'multiple') {
                const arr = this.internalSelected as unknown[]
                const idx = arr.indexOf(key)
                if (idx >= 0) {
                    arr.splice(idx, 1)
                } else {
                    arr.push(key)
                }
                this.$emit('update:selected', [...arr])
                this.$emit('select', nodeData, key)
            }
        },

        /*
         * Whether a node has children to show, or may still load some. The filter
         * may hide all of them.
         */
        isExpandable(nodeData: TreeNodeData): boolean {
            const fields = this.resolvedFields
            if (getIsLeaf(nodeData, fields)) return false
            const own = getChildren(nodeData, fields)
            const children = own?.length
                ? own
                : this.lazy && this.lazyChildrenCache[String(getNodeKey(nodeData, fields))]
            if (children && children.length > 0) return this.filterNodes(children).length > 0
            return this.lazy
        },

        handleNodeClick(key: unknown, nodeData: TreeNodeData): void {
            this.$emit('node-click', nodeData, key)
            if (this.selectionMode === 'checkbox') {
                this.toggleCheck(key, nodeData)
            } else {
                this.handleSelect(key, nodeData)
            }
            if (this.expandOnClickNode && this.isExpandable(nodeData)) {
                this.toggleExpand(key, nodeData)
            }
        },

        setFocused(key: unknown): void {
            this.focusedKey = key
        },

        onKeydown(e: KeyboardEvent): void {
            const el = this.$el as HTMLElement
            const control = findControl(e, el)
            // something in a node has used the key, for example a dropdown
            if (control && e.defaultPrevented) return
            const isPress = e.key === 'Enter' || e.key === ' '
            // The mouse can't click a control in a disabled node, so a key goes to the node, which
            // ignores it. Tab still reaches a text field there, and it would only lack its spaces.
            const node = (e.target as Element).closest('[role="treeitem"]')
            const isDisabled =
                node?.getAttribute('aria-disabled') === 'true' && !control?.matches(':read-write')
            // the other keys still leave a button, a link or a checkbox
            if (control && !isDisabled && (isPress || control.matches(USES_ARROWS))) return
            const items = Array.from(el.querySelectorAll<HTMLElement>('[role="treeitem"]'))
            if (!items.length) return

            // the focus can also be on the checkbox of a node
            const active = document.activeElement?.closest<HTMLElement>('[role="treeitem"]')
            let currentIdx = active ? items.indexOf(active) : -1
            if (currentIdx < 0) currentIdx = items.findIndex((i) => i.tabIndex === 0)
            if (currentIdx < 0) currentIdx = 0

            let nextIdx = currentIdx

            // a closed node points to its children, which are on the left in right-to-left pages
            const [open, close] = isLaidOutRightToLeft(el)
                ? ['ArrowLeft', 'ArrowRight']
                : ['ArrowRight', 'ArrowLeft']
            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault()
                    nextIdx = Math.min(currentIdx + 1, items.length - 1)
                    break
                case 'ArrowUp':
                    e.preventDefault()
                    nextIdx = Math.max(currentIdx - 1, 0)
                    break
                case 'Home':
                    e.preventDefault()
                    nextIdx = 0
                    break
                case 'End':
                    e.preventDefault()
                    nextIdx = items.length - 1
                    break
                case open: {
                    e.preventDefault()
                    const cur = items[currentIdx]
                    if (!cur) break
                    if (cur.getAttribute('aria-expanded') === 'false') {
                        const keyStr = cur.getAttribute('data-node-key')
                        if (keyStr !== null) {
                            const nodeData = this.nodeDataMap[keyStr]
                            if (nodeData) {
                                // the attribute is a string, but the key can be a number
                                this.toggleExpand(
                                    getNodeKey(nodeData, this.resolvedFields),
                                    nodeData,
                                )
                            }
                        }
                    } else if (cur.getAttribute('aria-expanded') === 'true') {
                        nextIdx = Math.min(currentIdx + 1, items.length - 1)
                    }
                    break
                }
                case close: {
                    e.preventDefault()
                    const cur = items[currentIdx]
                    if (!cur) break
                    if (cur.getAttribute('aria-expanded') === 'true') {
                        const keyStr = cur.getAttribute('data-node-key')
                        if (keyStr !== null) {
                            const nodeData = this.nodeDataMap[keyStr]
                            if (nodeData) {
                                // the attribute is a string, but the key can be a number
                                this.toggleExpand(
                                    getNodeKey(nodeData, this.resolvedFields),
                                    nodeData,
                                )
                            }
                        }
                    } else {
                        let parent = cur.parentElement
                        while (parent && parent !== el) {
                            if (parent.getAttribute('role') === 'treeitem') {
                                const pidx = items.indexOf(parent as HTMLElement)
                                if (pidx >= 0) nextIdx = pidx
                                break
                            }
                            parent = parent.parentElement
                        }
                    }
                    break
                }
                case 'Enter':
                    e.preventDefault()
                    items[currentIdx]?.click()
                    break
                case ' ': {
                    e.preventDefault()
                    const cur = items[currentIdx]
                    // a click on the node would expand it too, and Tab doesn't reach its checkbox
                    const checkbox = cur?.querySelector<HTMLElement>(
                        ':scope > .b-tree-node-content > .b-tree-node-checkbox input',
                    )
                    ;(checkbox ?? cur)?.click()
                    break
                }
            }

            if (nextIdx !== currentIdx) {
                items[nextIdx].focus()
            }
        },
    },

    // not in mounted(), which doesn't run on a server
    created() {
        if (this.defaultExpandAll) {
            this.internalExpandedKeys = this.collectAllKeys(this.data)
        }
    },
})
</script>
