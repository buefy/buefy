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
        <span :class="buefyClass('radio.label', 'control-label')"><slot /></span>
    </label>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import CheckRadioMixin from '../../utils/CheckRadioMixin'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'

const Radio = defineComponent({
    name: 'BRadio',
    mixins: [CheckRadioMixin],
    computed: {
        rootPartClass(): CssClasses {
            const classes = ['b-radio radio', this.size, { 'is-disabled': this.disabled }]
            return this.buefyClass('radio', classes)
        },
        inputPartClass(): CssClasses {
            return this.buefyClass('radio.input')
        },
        checkPartClass(): CssClasses {
            return this.buefyClass('radio.check', ['check', this.type])
        },
    },
    methods: {
        buefyClass,
    },
})

export default Radio
</script>
