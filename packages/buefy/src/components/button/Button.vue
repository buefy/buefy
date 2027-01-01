<template>
    <component
        :is="computedTag"
        v-bind="getAttrs()"
        :type="isNativeControl ? nativeType : undefined"
        :disabled="isNativeControl ? $attrs.disabled : undefined"
        :aria-busy="loading || $attrs['aria-busy']"
        :aria-disabled="loading || $attrs['aria-disabled']">
        <b-icon v-if="iconLeft" :pack="iconPack" :icon="iconLeft" :size="iconSize" />
        <span v-if="label">{{ label }}</span>
        <span v-else-if="$slots.default">
            <slot />
        </span>
        <b-icon v-if="iconRight" :pack="iconPack" :icon="iconRight" :size="iconSize" />
    </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import BIcon from '../icon/Icon.vue'
import { currentConfig } from '../../utils/appConfig'
import config from '../../utils/config'
import { buefyClass, hasCssAdapter } from '../../utils/cssAdapter'
import { trackElement } from '../../utils/knownElements'

// Allowed native types.
const NATIVE_TYPES = ['button', 'submit', 'reset'] as const
export type ButtonNativeType = (typeof NATIVE_TYPES)[number]

export default defineComponent({
    name: 'BButton',
    components: { BIcon },
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="$attrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    inheritAttrs: false,
    props: {
        type: [String, Object],
        size: String,
        label: String,
        iconPack: String,
        iconLeft: String,
        iconRight: String,
        rounded: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultButtonRounded
            },
        },
        loading: Boolean,
        outlined: Boolean,
        expanded: Boolean,
        inverted: Boolean,
        focused: Boolean,
        active: Boolean,
        hovered: Boolean,
        selected: Boolean,
        nativeType: {
            type: String as PropType<ButtonNativeType>,
            default: 'button',
            validator: (value: unknown) => {
                return NATIVE_TYPES.indexOf(value as ButtonNativeType) >= 0
            },
        },
        tag: {
            type: [String, Object],
            default: 'button',
            validator: (value: unknown) => {
                return (
                    typeof value === 'object' ||
                    config.defaultLinkTags.indexOf(value as string) >= 0
                )
            },
        },
    },
    computed: {
        computedTag() {
            if (this.$attrs.disabled != null && this.$attrs.disabled !== false) {
                return 'button'
            }
            return this.tag
        },
        /*
         * Whether the rendered tag is a native button or input, the only tags
         * that understand `type` and `disabled`. Elsewhere `disabled: false`
         * would render a `disabled="false"` attribute that looks disabled.
         */
        isNativeControl(): boolean {
            const tag = this.computedTag
            return typeof tag === 'string' && ['button', 'input'].includes(tag)
        },
        iconSize() {
            if (!this.size || this.size === 'is-medium') {
                return 'is-small'
            } else if (this.size === 'is-large') {
                return 'is-medium'
            }
            return this.size
        },
    },
    methods: {
        buefyClass,
        /** A method, because `$attrs` isn't reactive. */
        getAttrs() {
            const { size, type } = this
            const classes = [
                size,
                type,
                {
                    'is-rounded': this.rounded,
                    'is-loading': this.loading,
                    'is-outlined': this.outlined,
                    'is-fullwidth': this.expanded,
                    'is-inverted': this.inverted,
                    'is-focused': this.focused,
                    'is-active': this.active,
                    'is-hovered': this.hovered,
                    'is-selected': this.selected,
                },
            ]
            const attrs: Record<string, unknown> = {
                // also keeps its place as the first attribute
                class: undefined,
                ...(this.loading ? this.withoutClicks(this.$attrs) : this.$attrs),
            }
            attrs.class = hasCssAdapter(this)
                ? [
                      this.buefyClass('button', ['button', classes], () => ({
                          type,
                          size,
                          rounded: this.rounded,
                          loading: this.loading,
                          outlined: this.outlined,
                          expanded: this.expanded,
                          inverted: this.inverted,
                          focused: this.focused,
                          active: this.active,
                          hovered: this.hovered,
                          selected: this.selected,
                      })),
                      attrs.class,
                  ]
                : // The order that the HTML has always had. Apps have it in snapshots.
                  ['button', attrs.class, classes]
            return attrs
        },
        /**
         * The attributes for a button that is loading. Bulma's `is-loading` only
         * stops the mouse, so Enter or Space would send a form a second time. The
         * `disabled` attribute would do it too, but it takes the focus away.
         *
         * As with the mouse, elements around the button still get the click, so a
         * dropdown opens when its trigger is loading. Listeners with `.once` stay,
         * because Vue would let them run again after they were taken away.
         */
        withoutClicks(attrs: Record<string, unknown>) {
            const isClick = /^onClick(Capture|Passive)*$/
            const rest = Object.entries(attrs).filter(([name]) => !isClick.test(name))
            return {
                ...Object.fromEntries(rest),
                // before the listeners of a custom tag, so that a router link stays
                onClickCapture: (event: Event) => event.preventDefault(),
            }
        },
    },
    created() {
        trackElement(this, { kind: 'control' })
    },
})
</script>
