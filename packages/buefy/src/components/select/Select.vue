<template>
    <div :class="controlPartClass" v-bind="rootAttrs">
        <span :class="boxPartClass">
            <select
                v-model="computedValue"
                ref="select"
                :multiple="multiple"
                :size="nativeSize"
                v-bind="getSelectAttrs()"
                @blur="onBlur"
                @focus="$emit('focus', $event)">
                <template v-if="placeholder">
                    <option v-if="marksPlaceholder" :value="null" disabled hidden selected>
                        {{ placeholder }}
                    </option>
                    <option
                        v-else-if="computedValue == null"
                        :value="null"
                        disabled
                        hidden
                        @vue:mounted="clearPlaceholderValue">
                        {{ placeholder }}
                    </option>
                </template>

                <slot />
            </select>
        </span>

        <b-icon v-if="icon" v-bind="iconPartAttrs" :icon="icon" :pack="iconPack" :size="iconSize" />
    </div>
</template>

<script lang="ts">
import { defineComponent, mergeProps } from 'vue'
import type { PropType, VNode } from 'vue'
import BIcon from '../icon/Icon.vue'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { localeProp, statusIconProp, useFormElementMixin } from '../../utils/FormElementMixin'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import { markSelected } from '../../utils/selectedOption'
import { isSSR } from '../../utils/ssr'
import { trackElement } from '../../utils/knownElements'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ModelValue = any

export default defineComponent({
    name: 'BSelect',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BIcon,
    },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLSelectElement>()],
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        /** @deprecated Has no effect on this component. */
        statusIcon: statusIconProp,
        modelValue: {
            type: [
                String,
                Number,
                Boolean,
                Object,
                Array,
                Function,
                Date,
                null,
            ] as PropType<ModelValue>,
            default: null,
        },
        placeholder: String,
        multiple: Boolean,
        nativeSize: [String, Number],
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        blur: (_event: FocusEvent) => true,
        focus: (_event: FocusEvent) => true,
        'update:modelValue': (_value: ModelValue) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            selected: this.modelValue,
            _elementRef: 'select',
        }
    },
    computed: {
        controlPartClass(): unknown {
            const classes = [
                'control',
                { 'is-expanded': this.expanded, 'has-icons-left': this.icon },
            ]
            return this.buefyClass('select.control', classes, () => ({
                expanded: this.expanded,
                hasIconLeft: !!this.icon,
            }))
        },
        boxPartClass(): unknown {
            return this.buefyClass('select.box', ['select', this.spanClasses], this.getSelectState)
        },
        selectPartClass(): unknown {
            return this.buefyClass('select', undefined, () => ({
                ...this.getSelectState(),
                hasIconLeft: !!this.icon,
            }))
        },
        iconPartAttrs(): object {
            return getRootPartAttrs(this, 'select.icon', 'is-left', () => ({
                side: 'left',
            }))
        },
        computedValue: {
            get() {
                return this.selected
            },
            set(value: ModelValue) {
                this.selected = value
                this.$emit('update:modelValue', value)
                !this.isValid && this.checkHtml5Validity()
            },
        },
        /**
         * Only on a server: in the browser, `v-model` selects the placeholder. A `selected` there
         * would stay with `multiple` and `null`, so that `required` accepts the placeholder.
         */
        marksPlaceholder(): boolean {
            return isSSR && !this.multiple && this.computedValue == null
        },
        spanClasses() {
            return [
                this.size,
                this.statusType,
                {
                    'is-fullwidth': this.expanded,
                    'is-loading': this.loading,
                    'is-multiple': this.multiple,
                    'is-rounded': this.rounded,
                    'is-empty': this.selected === null,
                },
            ]
        },
    },
    watch: {
        /*
         * When v-model is changed:
         *   1. Set the selected option.
         *   2. If it's invalid, validate again.
         */
        modelValue(value) {
            this.selected = value
            !this.isValid && this.checkHtml5Validity()
        },
    },
    methods: {
        buefyClass,
        /** What both `select.box` and `select` tell an adapter. */
        getSelectState() {
            return {
                type: this.statusType,
                size: this.size,
                expanded: this.expanded,
                loading: this.loading,
                multiple: this.multiple,
                rounded: this.rounded,
                empty: this.selected === null,
            }
        },
        /** Not a computed property, because Vue changes `$attrs` in place. */
        getSelectAttrs() {
            return mergeProps(this.fallthroughAttrs, { class: this.selectPartClass })
        },
        /*
         * Vue removes the value attribute of an option bound to null, so its value
         * falls back to its text and a required select takes the placeholder as a
         * choice. Give it the empty value of a placeholder option; v-model still
         * matches it by the bound null (#4120).
         */
        clearPlaceholderValue({ el }: VNode) {
            ;(el as HTMLOptionElement).value = ''
        },
    },
    created() {
        trackElement(this, { kind: 'control' })
        const options = this.$slots.default
        if (!isSSR || !options) return
        // A server would send no selected option, and the page would show the first one until it is
        // hydrated (#4719). Not in the template, because the HTML and the options that `v-model`
        // finds have to stay the same in the browser.
        this.$.slots = {
            ...this.$.slots,
            default: () => markSelected(options(), this.computedValue, this.multiple) as VNode[],
        }
    },
})
</script>
