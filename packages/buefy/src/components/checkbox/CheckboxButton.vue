<template>
    <div :class="controlPartClass" v-bind="rootAttrs">
        <label
            :class="buttonPartClass"
            ref="label"
            :disabled="disabledOrUndefined"
            @click="($refs.input as HTMLElement).focus({ focusVisible: false })"
            @keydown.prevent.enter="($refs.label as HTMLElement).click()">
            <slot />
            <input
                v-model="computedValue"
                :id="idForInput"
                :aria-label="ariaLabelForInput"
                type="checkbox"
                ref="input"
                v-bind="{ class: inputPartClass }"
                @click.stop
                :disabled="disabledOrUndefined"
                :required="requiredOrUndefined"
                :name="name"
                :value="nativeValue"
                @focus="isFocused = true"
                @blur="isFocused = false" />
        </label>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import CheckRadioMixin from '../../utils/CheckRadioMixin'
import { buefyClass } from '../../utils/cssAdapter'
import type { PartState } from '../../utils/cssAdapter'
import { isChecked } from '../../utils/looseEqual'
import { trackElement } from '../../utils/knownElements'

export default defineComponent({
    name: 'BCheckboxButton',
    mixins: [CheckRadioMixin],
    props: {
        type: {
            type: String,
            default: 'is-primary',
        },
        expanded: Boolean,
    },
    data() {
        return {
            isFocused: false,
        }
    },
    computed: {
        controlPartClass(): unknown {
            const classes = ['control', { 'is-expanded': this.expanded }]
            return this.buefyClass('checkbox-button.control', classes)
        },
        inputPartClass(): unknown {
            return this.buefyClass('checkbox-button.input')
        },
        buttonPartClass(): unknown {
            const classes = [
                'b-checkbox checkbox button',
                this.checked ? this.type : null,
                this.size,
                { 'is-disabled': this.disabled, 'is-focused': this.isFocused },
            ]
            return this.buefyClass('checkbox-button', classes)
        },
        checked(): boolean {
            return isChecked(this.newValue, this.nativeValue)
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'checkbox-button'> {
            return {
                type: this.type,
                size: this.size,
                expanded: this.expanded,
                focused: this.isFocused,
                checked: this.checked,
            }
        },
    },
    created() {
        trackElement(this, { kind: 'control' })
    },
})
</script>
