<template>
    <component
        :is="tag"
        role="button"
        :href="href"
        :disabled="disabledOrUndefined"
        :class="buttonPartClass"
        v-bind="$attrs"
        @click.prevent="page.click"
        :aria-label="page['aria-label']"
        :aria-current="page.isCurrent || undefined">
        <slot>{{ page.number }}</slot>
    </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import config from '../../utils/config'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses, CssRootPart } from '../../utils/cssAdapter'
import type { PaginationPage } from './types'

export default defineComponent({
    name: 'BPaginationButton',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="$attrs" forwarding above.
    compatConfig: { INSTANCE_LISTENERS: false },
    props: {
        page: {
            type: Object as PropType<PaginationPage>,
            required: true,
        },
        tag: {
            type: [String, Object],
            default: 'a',
            validator: (value) => {
                return (
                    typeof value === 'object' ||
                    config.defaultLinkTags.indexOf(value as string) >= 0
                )
            },
        },
        disabled: {
            type: Boolean,
            default: false,
        },
        /** @internal Only for components of Buefy, see `getRootPartAttrs()`. */
        cssPart: Object as PropType<CssRootPart>,
    },
    computed: {
        buttonPartClass(): CssClasses {
            const { isCurrent, class: pageClass } = this.page
            const classes = ['pagination-link', { 'is-current': isCurrent, [pageClass]: true }]
            return this.buefyClass(this.cssPart ?? 'pagination.button', classes, undefined)
        },
        href() {
            if (this.tag === 'a') {
                return '#'
            } else {
                return undefined
            }
        },
        isDisabled() {
            return this.disabled || this.page.disabled
        },
        disabledOrUndefined() {
            return this.isDisabled || undefined
        },
    },
    methods: { buefyClass },
})
</script>
