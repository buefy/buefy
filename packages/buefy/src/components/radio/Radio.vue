<template>
    <label
        :class="
            buefyClass('radio', ['b-radio radio', size, { 'is-disabled': disabled }], () => ({
                size,
                disabled,
                checked: isSelected(),
            }))
        "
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
            @click.stop
            :disabled="disabledOrUndefined"
            :required="requiredOrUndefined"
            :name="name"
            :value="nativeValue" />
        <span
            :class="
                buefyClass('radio.check', ['check', type], () => ({ type, checked: isSelected() }))
            " />
        <span :class="buefyClass('radio.label', 'control-label', () => ({ disabled }))"
            ><slot
        /></span>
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
    methods: {
        buefyClass,
        isSelected(): boolean {
            return looseEqual(this.newValue, this.nativeValue)
        },
    },
})

export default Radio
</script>
