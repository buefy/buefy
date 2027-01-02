<script lang="ts">
import { defineComponent, h as createElement, Transition, vShow, withDirectives } from 'vue'
import type { PropType } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'

export const COLLAPSE_POSITIONS = ['is-top', 'is-bottom'] as const
export type CollapsePosition = (typeof COLLAPSE_POSITIONS)[number]

/**
 * Shows and hides content below or above a trigger.
 *
 * @remarks
 * The trigger is a plain element with a click listener. It can't be reached with the keyboard,
 * so the app has to put a button in the `trigger` slot, with `aria-expanded` and `aria-controls`.
 *
 * Closed content is hidden but stays rendered, so fields in it keep their values.
 */
export default defineComponent({
    name: 'BCollapse',
    props: {
        modelValue: {
            type: Boolean,
            default: true,
        },
        /** Name of a Vue transition. Its classes have to exist in the CSS of the app or Buefy. */
        animation: {
            type: String,
            default: 'fade',
        },
        /** The `id` of the content, for `aria-controls` on the button in the `trigger` slot. */
        ariaId: {
            type: String,
            default: '',
        },
        /** Where the trigger is, seen from the content. */
        position: {
            type: String as PropType<CollapsePosition>,
            default: 'is-top',
            validator(value: CollapsePosition) {
                return COLLAPSE_POSITIONS.indexOf(value) > -1
            },
        },
    },
    emits: {
        close: () => true,
        open: () => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (_value: boolean) => true,
    },
    data() {
        return {
            isOpen: this.modelValue,
        }
    },
    watch: {
        modelValue(value) {
            this.isOpen = value
        },
    },
    methods: {
        buefyClass,
        /** Also changes its own state, so that a collapse without `v-model` works. */
        toggle() {
            this.isOpen = !this.isOpen
            this.$emit('update:modelValue', this.isOpen)
            this.isOpen ? this.$emit('open') : this.$emit('close')
        },
    },
    render() {
        const trigger = createElement(
            'div',
            {
                class: this.buefyClass('collapse.trigger', 'collapse-trigger'),
                onClick: this.toggle,
            },
            this.$slots.trigger ? this.$slots.trigger({ open: this.isOpen }) : undefined,
        )
        const content = withDirectives(
            createElement(Transition, { name: this.animation }, () => [
                createElement(
                    'div',
                    {
                        class: this.buefyClass('collapse.content', 'collapse-content'),
                        id: this.ariaId,
                    },
                    this.$slots,
                ),
            ]),
            [[vShow, this.isOpen]],
        )
        return createElement(
            'div',
            { class: this.buefyClass('collapse', 'collapse') },
            this.position === 'is-top' ? [trigger, content] : [content, trigger],
        )
    },
})
</script>
