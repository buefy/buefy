<template>
    <li :class="buefyClass('breadcrumb.item', { 'is-active': active })" v-bind="rootAttrs">
        <component :is="tag" v-bind="getLinkAttrs()">
            <slot />
        </component>
    </li>
</template>

<script lang="ts">
import { defineComponent, mergeProps } from 'vue'

import { currentConfig } from '../../utils/appConfig'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'

export default defineComponent({
    name: 'BBreadcrumbItem',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin],
    props: {
        tag: {
            type: [String, Object],
            default: () => {
                return currentConfig().defaultBreadcrumbTag
            },
        },
        active: Boolean,
    },
    methods: {
        buefyClass,
        /** Not a computed property, because Vue changes `$attrs` in place. */
        getLinkAttrs() {
            return mergeProps({ class: this.buefyClass('breadcrumb.link') }, this.fallthroughAttrs)
        },
    },
})
</script>
