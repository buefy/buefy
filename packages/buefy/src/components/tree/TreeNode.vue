<template>
    <li
        :class="
            buefyClass('tree.node', [
                'b-tree-node',
                {
                    'is-expanded': isExpanded,
                    'is-selected': isSelected,
                    'is-disabled': isDisabled,
                    'is-loading': isLoading,
                    'has-load-error': hasLoadError,
                },
            ])
        "
        role="treeitem"
        :aria-expanded="hasExpandToggle ? isExpanded : undefined"
        :aria-selected="
            tree.selectionMode !== 'checkbox' && tree.selectionMode !== 'none'
                ? isSelected
                : undefined
        "
        :aria-checked="
            tree.selectionMode === 'checkbox'
                ? checkState === 'indeterminate'
                    ? 'mixed'
                    : checkState === 'checked'
                : undefined
        "
        :aria-level="depth"
        :aria-setsize="setsize"
        :aria-posinset="posinset"
        :aria-disabled="isDisabled || undefined"
        :tabindex="isFocused ? 0 : -1"
        :data-node-key="myKeyStr"
        @click.stop="onClick"
        @focus="onFocus">
        <div :class="buefyClass('tree.content', 'b-tree-node-content')">
            <span
                :class="
                    buefyClass('tree.toggle', [
                        'b-tree-node-toggle',
                        { 'is-invisible': !hasExpandToggle },
                    ])
                "
                @click.stop="onToggleClick">
                <b-icon
                    v-if="isLoading"
                    icon="loading"
                    both
                    v-bind="getIconPartAttrs('tree.toggle-icon', 'b-tree-loading-icon')" />
                <b-icon
                    v-else-if="hasExpandToggle"
                    v-bind="getIconPartAttrs('tree.toggle-icon')"
                    :icon="isExpanded ? 'menu-down' : 'menu-right'"
                    both />
            </span>

            <span
                v-if="tree.selectionMode === 'checkbox'"
                :class="buefyClass('tree.checkbox', 'b-tree-node-checkbox')"
                aria-hidden="true"
                @focusin="focusNode"
                @click.stop
                @keydown.enter.stop
                @keydown.space.stop>
                <b-checkbox
                    :ref="skipWithTab"
                    :model-value="checkState === 'checked'"
                    :indeterminate="checkState === 'indeterminate'"
                    :disabled="isDisabled"
                    tabindex="-1"
                    @update:model-value="onCheckboxClick" />
            </span>

            <component v-if="iconSlotComponent" :is="iconSlotComponent" />
            <template v-else>
                <b-icon
                    v-if="hasExpandToggle || isLoading"
                    :icon="isExpanded ? 'folder-open-outline' : 'folder-outline'"
                    both
                    v-bind="getIconPartAttrs('tree.icon', 'b-tree-node-icon')" />
                <b-icon
                    v-else
                    icon="file-outline"
                    both
                    v-bind="getIconPartAttrs('tree.icon', 'b-tree-node-icon')" />
            </template>

            <span :class="buefyClass('tree.label', 'b-tree-node-label')">
                <component v-if="labelSlotComponent" :is="labelSlotComponent" />
                <template v-else>{{ label }}</template>
            </span>

            <span v-if="hasLoadError" :class="buefyClass('tree.error', 'b-tree-node-error')">
                <b-icon
                    icon="alert-circle-outline"
                    both
                    type="is-danger"
                    v-bind="getIconPartAttrs('tree.error-icon')" />
            </span>
        </div>

        <ul
            v-if="isExpanded && effectiveChildren.length"
            :class="buefyClass('tree.children', 'b-tree-children')"
            role="group">
            <b-tree-node
                v-for="(child, idx) in effectiveChildren"
                :key="resolveChildKey(child, idx)"
                :data="child"
                :depth="depth + 1"
                :setsize="effectiveChildren.length"
                :posinset="idx + 1" />
        </ul>
    </li>
</template>

<script lang="ts">
import { defineComponent, inject } from 'vue'
import type { PropType, Component, ComponentPublicInstance } from 'vue'
import BIcon from '../icon/Icon.vue'
import BCheckbox from '../checkbox/Checkbox.vue'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { BTreeProvide } from './TreeTypes'
import { getLabel, getChildren, getNodeKey, isNodeDisabled, hasKey } from '../../utils/TreeHelpers'
import type { TreeNodeData } from '../../utils/TreeHelpers'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

export default defineComponent({
    name: 'BTreeNode',

    components: { BIcon, BCheckbox },

    props: {
        data: {
            type: Object as PropType<TreeNodeData>,
            required: true,
        },
        depth: {
            type: Number,
            required: true,
        },
        setsize: {
            type: Number,
            required: true,
        },
        posinset: {
            type: Number,
            required: true,
        },
    },

    setup() {
        const tree = inject<BTreeProvide>('BTree')
        if (!tree) throw new Error('BTreeNode must be used inside BTree')
        return { tree }
    },

    computed: {
        fields() {
            return this.tree.resolvedFields
        },

        myKey(): unknown {
            return getNodeKey(this.data, this.fields)
        },

        myKeyStr(): string {
            return String(this.myKey ?? '')
        },

        label(): string {
            return getLabel(this.data, this.fields)
        },

        ownChildren(): TreeNodeData[] {
            return getChildren(this.data, this.fields) ?? []
        },

        lazyChildren(): TreeNodeData[] {
            if (!this.tree.lazy || this.myKey === undefined || this.myKey === null) return []
            return this.tree.lazyChildrenCache[this.myKeyStr] ?? []
        },

        effectiveChildren(): TreeNodeData[] {
            return this.tree.filterNodes(
                this.ownChildren.length > 0 ? this.ownChildren : this.lazyChildren,
            )
        },

        isDisabled(): boolean {
            return isNodeDisabled(this.data, this.fields)
        },

        isExpanded(): boolean {
            return hasKey(this.tree.expandedKeySet, this.myKey)
        },

        isSelected(): boolean {
            if (this.tree.selectionMode === 'single') {
                return this.tree.internalSelected === this.myKey
            }
            if (this.tree.selectionMode === 'multiple') {
                return hasKey(this.tree.selectedKeySet, this.myKey)
            }
            return false
        },

        checkState() {
            if (this.tree.selectionMode !== 'checkbox') return 'unchecked' as const
            return this.tree.getCheckState(this.data)
        },

        isLoading(): boolean {
            return this.tree.loadingKeys.includes(this.myKey)
        },

        hasLoadError(): boolean {
            return this.tree.loadErrorKeys.includes(this.myKey)
        },

        isFocused(): boolean {
            if (this.tree.focusedKey === null && this.posinset === 1 && this.depth === 1) {
                return true
            }
            return this.tree.focusedKey === this.myKey
        },

        hasExpandToggle(): boolean {
            if (this.isLoading && this.ownChildren.length === 0) return false
            return this.tree.isExpandable(this.data)
        },

        labelSlotComponent(): Component | null {
            const slot = this.tree.$slots.default
            if (!slot) return null
            return (() =>
                slot({
                    node: this.data,
                    data: this.data,
                    depth: this.depth,
                    expanded: this.isExpanded,
                    checked: this.checkState === 'checked',
                    indeterminate: this.checkState === 'indeterminate',
                    selected: this.isSelected,
                })) as Component
        },

        iconSlotComponent(): Component | null {
            const slot = this.tree.$slots.icon
            if (!slot) return null
            return (() => slot({ node: this.data, expanded: this.isExpanded })) as Component
        },
    },

    methods: {
        buefyClass,
        getIconPartAttrs(
            name: 'tree.toggle-icon' | 'tree.icon' | 'tree.error-icon',
            classes?: string,
        ) {
            return getRootPartAttrs(this, name, classes)
        },

        resolveChildKey(child: TreeNodeData, idx: number): string | number | symbol {
            const k = getNodeKey(child, this.fields)
            return k !== undefined && k !== null ? (k as string | number | symbol) : idx
        },

        onClick(): void {
            if (this.isDisabled) return
            this.tree.handleNodeClick(this.myKey, this.data)
        },

        onToggleClick(): void {
            if (this.isDisabled) return
            if (this.hasExpandToggle) {
                this.tree.toggleExpand(this.myKey, this.data)
            }
        },

        /*
         * The node itself has the state and the keys, so its checkbox is only for the mouse. The
         * `tabindex` of a checkbox is on its label and not on its input.
         */
        skipWithTab(checkbox: unknown): void {
            // null when the checkbox goes away; its own refs aren't set yet when it appears
            const el = (checkbox as ComponentPublicInstance | null)?.$el as HTMLElement | undefined
            el?.querySelector('input')?.setAttribute('tabindex', '-1')
        },

        onCheckboxClick(): void {
            if (this.isDisabled) return
            this.tree.toggleCheck(this.myKey, this.data)
            // Safari on a Mac doesn't focus a checkbox that is clicked
            this.focusNode()
        },

        /*
         * Screen readers don't see the checkbox. A click puts the focus on it, in Safari only after
         * the `click` event.
         */
        focusNode(): void {
            ;(this.$el as HTMLElement).focus({ preventScroll: true })
        },

        onFocus(): void {
            this.tree.setFocused(this.myKey)
        },
    },

    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (this.myKey !== undefined && this.myKey !== null) {
            this.tree.registerNode(this.myKey, this.data)
        }
    },

    beforeUnmount() {
        markUnmounting(this)
        if (this.myKey !== undefined && this.myKey !== null) {
            this.tree.unregisterNode(this.myKey)
        }
    },
})
</script>
