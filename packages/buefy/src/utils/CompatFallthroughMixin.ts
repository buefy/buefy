import { defineComponent } from 'vue'
import type { StyleValue } from 'vue'

import { currentConfig } from './appConfig'

// the parts of `BField` this mixin reads
interface LabelingField {
    labelFor?: string
    parent?: LabelingField | false | null
}

export default defineComponent({
    inheritAttrs: false,
    inject: {
        compatParentField: {
            from: 'BField',
            default: null,
        },
    },
    props: {
        compatFallthrough: {
            type: Boolean,
            default: () => currentConfig().defaultCompatFallthrough,
        },
    },
    computed: {
        /*
         * Whether the `id` attribute goes to the underlying input even though
         * `compatFallthrough` is on: with `id-on-input` (#4659), which only form
         * components have, or when the closest `BField` with a `label-for`
         * targets that `id`, because the label must point at the native input
         * to label it (#4159). Fields wrapped by grouped, addons, or
         * horizontal fields have no `label-for` of their own, so the lookup
         * climbs to the outer field.
         */
        isIdForInput(): boolean {
            const id = this.$attrs.id
            if (!this.compatFallthrough || id == null || !this.hasFallthroughInput()) {
                return false
            }
            // from `$props`, because Vue warns about unknown properties of `this`
            if ((this.$props as { idOnInput?: boolean }).idOnInput) return true
            let field = this.compatParentField as LabelingField | null
            while (field) {
                if (field.labelFor != null) return field.labelFor === id
                field = field.parent || null
            }
            return false
        },
        rootAttrs() {
            return this.compatFallthrough
                ? {
                      class: this.$attrs.class,
                      style: this.$attrs.style as StyleValue,
                      id: this.isIdForInput ? undefined : (this.$attrs.id as string | undefined),
                  }
                : {}
        },
        fallthroughAttrs() {
            if (this.compatFallthrough) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { style: _1, class: _2, id: _3, ...rest } = this.$attrs
                return this.isIdForInput ? { ...rest, id: this.$attrs.id } : rest
            } else {
                return this.$attrs
            }
        },
    },
    methods: {
        /*
         * Whether `fallthroughAttrs` currently reach a rendered input.
         * Components that may render no input (e.g. inline pickers) override
         * this, so the `id` stays on the root element then.
         * It runs inside the `isIdForInput` computed, so only reactive state
         * is tracked: `$slots` is not, and a slot added or removed later
         * takes effect when another dependency changes.
         */
        hasFallthroughInput(): boolean {
            return true
        },
    },
})
