<template>
    <label
        :class="rootPartClass"
        ref="label"
        :disabled="disabledOrUndefined"
        @click="($refs.input as HTMLElement).focus({ focusVisible: false })"
        @keydown.prevent.enter="($refs.label as HTMLElement).click()"
        @keydown.prevent.space="($refs.label as HTMLElement).click()"
        v-bind="rootAttrs">
        <!-- Checkbox needs to listen for a space event instead of a just a
             click and enter event so that that using the keyboard spacebar will also
             trigger the checkbox change in the b-table -->
        <input
            v-model="computedValue"
            :id="idForInput || inputId || undefined"
            :indeterminate.prop="indeterminate"
            type="checkbox"
            ref="input"
            v-bind="{ class: inputPartClass }"
            @click.stop
            :autocomplete="autocomplete"
            :disabled="disabledOrUndefined"
            :required="requiredOrUndefined"
            :name="name"
            :value="nativeValue"
            :true-value="trueValue"
            :false-value="falseValue"
            :aria-label="ariaLabelForInput"
            :aria-labelledby="ariaLabelledby" />
        <span :class="checkPartClass">
            <svg
                v-if="isChecked || indeterminate"
                :viewBox="checkmarkAlias.viewBox || '0 0 1 1'"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true">
                <path fill="currentColor" :d="checkmarkAlias.path" />
            </svg>
        </span>
        <span
            :id="$slots.default && !/\s/.test(ariaLabelledby ?? '') ? ariaLabelledby : undefined"
            :class="labelPartClass"
            ><slot
        /></span>
    </label>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import CheckRadioMixin from '../../utils/CheckRadioMixin'
import { buefyClass } from '../../utils/cssAdapter'
import { isChecked } from '../../utils/looseEqual'
import { resolveAlias } from '../../utils/iconAliases'
import type { SvgIconAlias } from '../../utils/config'

export default defineComponent({
    name: 'BCheckbox',
    mixins: [CheckRadioMixin],
    props: {
        indeterminate: Boolean,
        /**
         * The ids of what names the checkbox. A single one is also the id of the text of the
         * checkbox, if it has a text.
         *
         * @remarks
         * Without a text, the empty element would take the id from the element that the app
         * means, and leave the checkbox without a name. A list of ids can't be an id.
         */
        ariaLabelledby: String,
        trueValue: {
            type: [String, Number, Boolean, Function, Object, Array],
            default: true,
        },
        falseValue: {
            type: [String, Number, Boolean, Function, Object, Array],
            default: false,
        },
        autocomplete: {
            type: String,
            default: 'on',
        },
        inputId: {
            type: String,
            default: '',
        },
    },
    computed: {
        rootPartClass(): unknown {
            const classes = ['b-checkbox checkbox', this.size, { 'is-disabled': this.disabled }]
            return this.buefyClass('checkbox', classes, () => ({
                size: this.size,
                disabled: this.disabled,
                checked: this.isChecked,
            }))
        },
        inputPartClass(): unknown {
            return this.buefyClass('checkbox.input', undefined, () => ({
                type: this.type,
                size: this.size,
            }))
        },
        checkPartClass(): unknown {
            return this.buefyClass('checkbox.check', ['check', this.type], () => ({
                type: this.type,
                checked: this.isChecked,
                indeterminate: this.indeterminate,
            }))
        },
        labelPartClass(): unknown {
            return this.buefyClass('checkbox.label', 'control-label', () => ({
                disabled: this.disabled,
            }))
        },
        isChecked(): boolean {
            return isChecked(this.computedValue, this.nativeValue, this.trueValue)
        },
        checkmarkAlias(): SvgIconAlias {
            const key = this.indeterminate ? 'checkboxIndeterminate' : 'checkboxOn'
            return resolveAlias(key, this.$.appContext) as SvgIconAlias
        },
    },
    methods: { buefyClass },
})
</script>
