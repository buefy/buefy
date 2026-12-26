import { defineComponent } from 'vue'

import { isUnmounting, markUnmounting } from './unmountGuard'

// the members of `BField` that are used here
interface LabelingField {
    registerControl?(control: unknown): void
    unregisterControl?(control: unknown): void
    updateLabels?(): void
}

/*
 * Tells the field around a form component about it, for the label of the field.
 *
 * `BLabelScope` is provided by components with controls of their own inside,
 * like pickers, dropdowns and tables. A field only labels controls in the same
 * scope as itself.
 */
export default defineComponent({
    inject: {
        labelingField: { from: 'BField', default: null },
        labelScope: { from: 'BLabelScope', default: null },
    },
    methods: {
        /*
         * The element that the label of a field points to. Without one, the
         * label names the field as a group.
         */
        getLabelTarget(): HTMLElement | null | undefined {
            return undefined
        },
        // called again by `activated`, which a field allows
        registerInField() {
            if (isUnmounting(this)) return
            ;(this.labelingField as LabelingField | null)?.registerControl?.(this)
        },
        unregisterInField() {
            ;(this.labelingField as LabelingField | null)?.unregisterControl?.(this)
        },
    },
    // after mounting, so that ids are never a part of the HTML of a server
    mounted() {
        this.registerInField()
    },
    activated() {
        this.registerInField()
    },
    updated() {
        // the element or its id may have changed
        ;(this.labelingField as LabelingField | null)?.updateLabels?.()
    },
    deactivated() {
        this.unregisterInField()
    },
    beforeUnmount() {
        markUnmounting(this)
        this.unregisterInField()
    },
})
