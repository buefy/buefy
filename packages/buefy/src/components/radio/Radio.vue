<template>
    <label
        :class="rootPartClass"
        ref="label"
        :disabled="disabledOrUndefined"
        @click="($refs.input as HTMLElement).focus({ focusVisible: false })"
        @keydown.prevent.enter="($refs.label as HTMLElement).click()"
        v-bind="rootAttrs">
        <input
            v-model="computedValue"
            :id="idForInput"
            :aria-label="ariaLabelForInput"
            type="radio"
            ref="input"
            v-bind="{ class: inputPartClass }"
            @click.stop
            :disabled="disabledOrUndefined"
            :required="requiredOrUndefined"
            :name="name"
            :value="nativeValue" />
        <span :class="checkPartClass" />
        <span :class="labelPartClass"><slot /></span>
    </label>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import CheckRadioMixin from '../../utils/CheckRadioMixin'
import { buefyClass } from '../../utils/cssAdapter'
import { looseEqual } from '../../utils/looseEqual'

const Radio = defineComponent({
    name: 'BRadio',
    mixins: [CheckRadioMixin],
    computed: {
        isRadioChecked(): boolean {
            return looseEqual(this.newValue, this.nativeValue)
        },
        rootPartClass(): unknown {
            const classes = ['b-radio radio', this.size, { 'is-disabled': this.disabled }]
            return this.buefyClass('radio', classes, () => ({
                size: this.size,
                disabled: this.disabled,
                checked: this.isRadioChecked,
            }))
        },
        inputPartClass(): unknown {
            return this.buefyClass('radio.input', undefined, () => ({
                type: this.type,
                size: this.size,
            }))
        },
        checkPartClass(): unknown {
            return this.buefyClass('radio.check', ['check', this.type], () => ({
                type: this.type,
                checked: this.isRadioChecked,
            }))
        },
        labelPartClass(): unknown {
            return this.buefyClass('radio.label', 'control-label', () => ({
                disabled: this.disabled,
            }))
        },
    },
    methods: { buefyClass },
})

export default Radio
</script>
