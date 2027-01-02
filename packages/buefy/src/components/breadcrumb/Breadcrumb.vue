<template>
    <nav :class="buefyClass('breadcrumb', breadcrumbClasses)">
        <ul v-bind="listPartAttrs">
            <slot />
        </ul>
    </nav>
</template>

<script lang="ts">
import { defineComponent, mergeProps } from 'vue'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'

export default defineComponent({
    name: 'BBreadcrumb',
    props: {
        align: {
            type: String,
            default: () => {
                return currentConfig().defaultBreadcrumbAlign
            },
        },
        separator: {
            type: String,
            default: () => {
                return currentConfig().defaultBreadcrumbSeparator
            },
        },
        size: {
            type: String,
            default: () => {
                return currentConfig().defaultBreadcrumbSize
            },
        },
    },

    computed: {
        /** Without a class, `mergeProps()` leaves it out. A server would write an empty one. */
        listPartAttrs() {
            return mergeProps({ class: this.buefyClass('breadcrumb.list') })
        },
        breadcrumbClasses() {
            return ['breadcrumb', this.align, this.separator, this.size]
        },
    },
    methods: { buefyClass },
})
</script>
