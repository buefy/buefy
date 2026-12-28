import { defineComponent } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { idOnInputProp } from './idOnInput'

/**
 * Lets Vue put the attributes on the root, unless the `id` goes to the input.
 *
 * @remarks
 * `inheritAttrs: false` as an option would also count for the components of apps that extend one of
 * ours with a template of their own, and those would lose their attributes. Vue has no public way
 * to decide it for each instance, so this sets what `renderComponentRoot()` and the server renderer
 * read from the internal instance.
 *
 * If a later Vue ignores it, nothing changes without `id-on-input`. With it, the `id` is on the
 * root and on the input, which the tests of `id-on-input` notice.
 *
 * Call it before every render: in `created()`, because a server doesn't run `beforeMount()`, and
 * in `beforeUpdate()`.
 */
function updateInheritAttrs(vm: ComponentPublicInstance & { idForInput?: string }) {
    // Vue sets the option of an app again after `created()`
    if (vm.$options.inheritAttrs !== undefined) return
    ;(vm.$ as unknown as { inheritAttrs?: boolean }).inheritAttrs = vm.idForInput === undefined
}

/**
 * Where the attributes of checkboxes, radio buttons and switches go: all on the root, except for
 * the `id` with `id-on-input` (#4659).
 *
 * @remarks
 * The input needs `:id="idForInput"`, and the root `v-bind="rootAttrs"` after its own attributes
 * and listeners, which gives the same HTML as the fallthrough of Vue.
 *
 * A component of an app that extends one of these and sets `inheritAttrs` decides itself where the
 * attributes go, so `id-on-input` does nothing there.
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
        /** `undefined` while Vue puts the attributes on the root. */
        rootAttrs(): Record<string, unknown> | undefined {
            return this.idForInput === undefined ? undefined : { ...this.$attrs, id: undefined }
        },
    },
    created() {
        updateInheritAttrs(this)
    },
    beforeUpdate() {
        updateInheritAttrs(this)
    },
})
