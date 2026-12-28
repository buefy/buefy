import { defineComponent } from 'vue'

import { idOnInputProp } from './idOnInput'
import { canMoveAttrs, setInheritAttrs } from './inheritAttrs'

/**
 * Where the attributes of checkboxes, radio buttons and switches go: all on the root, except for
 * `aria-label`, which names nothing there, and the `id` with `id-on-input` (#4659).
 *
 * @remarks
 * The input needs `:id="idForInput"` and `:aria-label="ariaLabelForInput"`, and the root
 * `v-bind="rootAttrs"` after its own attributes and listeners, which gives the same HTML as the
 * fallthrough of Vue.
 *
 * A component of an app that extends one of these and sets `inheritAttrs` decides itself where the
 * attributes go, so nothing moves there. With a template of its own, `aria-label` stays on the root.
 */
export default defineComponent({
    props: {
        idOnInput: idOnInputProp,
    },
    computed: {
        idForInput(): string | undefined {
            const id = this.$attrs.id as string | undefined
            if (!this.idOnInput || id == null) return undefined
            if (this.$options.inheritAttrs !== undefined) return undefined
            // Only a checkbox has `input-id`, for apps that give each of the two elements an id.
            // From `$props`, because Vue warns about unknown properties of `this`.
            const { inputId } = this.$props as { inputId?: string }
            return !inputId || inputId === id ? id : undefined
        },
        ariaLabelForInput(): string | undefined {
            const label = this.$attrs['aria-label'] as string | undefined
            return label != null && canMoveAttrs(this) ? label : undefined
        },
        /** `undefined` while Vue puts the attributes on the root. */
        rootAttrs(): Record<string, unknown> | undefined {
            const attrs: Record<string, unknown> = {}
            if (this.idForInput !== undefined) attrs.id = undefined
            if (this.ariaLabelForInput !== undefined) attrs['aria-label'] = undefined
            return Object.keys(attrs).length ? { ...this.$attrs, ...attrs } : undefined
        },
    },
    created() {
        setInheritAttrs(this, this.rootAttrs === undefined)
    },
    beforeUpdate() {
        setInheritAttrs(this, this.rootAttrs === undefined)
    },
})
