import { defineComponent } from 'vue'

import { isUnmounting, markUnmounting } from './unmountGuard'

// the members of `BField` that are used here
interface LabelingField {
    registerControl?(control: unknown): void
    unregisterControl?(control: unknown): void
    updateControl?(control: unknown): void
}

/*
 * Tells the field around a form component about it, for the label and the message
 * of the field.
 *
 * `BLabelScope` is provided by components with controls of their own inside,
 * like pickers, dropdowns and tables. A field only labels and describes
 * controls in the same scope as itself.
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
        /*
         * The elements that get `aria-describedby` and `aria-invalid` from a
         * field. Without one, the message describes the group.
         */
        getDescribedElements(): HTMLElement[] {
            const target = this.getLabelTarget()
            return target ? [target] : []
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
        // the element, its id or the attributes of the app may have changed
        ;(this.labelingField as LabelingField | null)?.updateControl?.(this)
    },
    deactivated() {
        this.unregisterInField()
    },
    beforeUnmount() {
        markUnmounting(this)
        this.unregisterInField()
    },
})
