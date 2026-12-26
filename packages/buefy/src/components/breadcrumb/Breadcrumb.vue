<template>
    <nav :class="breadcrumbClasses">
        <ul>
            <slot />
        </ul>
    </nav>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { currentConfig } from '../../utils/appConfig'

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
        breadcrumbClasses() {
            return ['breadcrumb', this.align, this.separator, this.size]
        },
    },
})
</script>
