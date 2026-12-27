<template>
    <b-tree
        :data="nodes"
        :selection-mode="mode"
        :default-expand-all="open"
        v-model:expanded-keys="expandedKeys"
        v-model:checked-keys="checkedKeys"
        v-model:selected="selected"
        :expand-on-click-node="false" />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'

import { BTree } from '../../src'
import { createNodes, type Node } from './data'

export default defineComponent({
    components: { BTree },
    props: {
        size: { type: Number, required: true },
        mode: { type: String as PropType<'single' | 'checkbox'>, required: true },
        open: Boolean,
    },
    data() {
        return {
            nodes: createNodes(this.size),
            expandedKeys: [] as unknown[],
            checkedKeys: [] as unknown[],
            selected: null as string | null,
        }
    },
    methods: {
        expandAll() {
            const keysOf = (nodes: Node[]): string[] =>
                nodes.flatMap(({ id, children }) => [id, ...keysOf(children ?? [])])
            this.expandedKeys = keysOf(this.nodes)
        },
    },
})
</script>
