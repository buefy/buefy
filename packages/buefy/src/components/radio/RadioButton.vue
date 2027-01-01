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
                type="radio"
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
import type { ExtractComponentProps } from '../../utils/helpers'
import CheckRadioMixin from '../../utils/CheckRadioMixin'
import { buefyClass } from '../../utils/cssAdapter'
import { looseEqual } from '../../utils/looseEqual'
import { trackElement } from '../../utils/knownElements'

const RadioButon = defineComponent({
    name: 'BRadioButton',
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
            return this.buefyClass('radio-button.control', classes, () => ({
                expanded: this.expanded,
            }))
        },
        inputPartClass(): unknown {
            return this.buefyClass('radio-button.input', undefined, () => ({
                type: this.type,
                size: this.size,
            }))
        },
        buttonPartClass(): unknown {
            return this.buefyClass(
                'radio-button',
                ['b-radio radio button', this.labelClass],
                () => ({
                    type: this.type,
                    size: this.size,
                    disabled: this.disabled,
                    focused: this.isFocused,
                    checked: this.isSelected,
                }),
            )
        },
        isSelected() {
            return looseEqual(this.newValue, this.nativeValue)
        },
        labelClass() {
            return [
                this.isSelected ? this.type : null,
                this.size,
                {
                    'is-selected': this.isSelected,
                    'is-disabled': this.disabled,
                    'is-focused': this.isFocused,
                },
            ]
        },
    },
    methods: { buefyClass },
    created() {
        trackElement(this, { kind: 'control' })
    },
})

export type RadioButonProps = ExtractComponentProps<typeof RadioButon>

export default RadioButon
</script>
