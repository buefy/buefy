<template>
    <div
        :class="
            buefyClass('checkbox-button.control', ['control', { 'is-expanded': expanded }], () => ({
                expanded,
            }))
        "
        v-bind="rootAttrs">
        <label
            :class="
                buefyClass(
                    'checkbox-button',
                    [
                        'b-checkbox checkbox button',
                        checked ? type : null,
                        size,
                        {
                            'is-disabled': disabled,
                            'is-focused': isFocused,
                        },
                    ],
                    () => ({ type, size, disabled, focused: isFocused, checked }),
                )
            "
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
        checked() {
            return isChecked(this.newValue, this.nativeValue)
        },
    },
    methods: { buefyClass },
    created() {
        trackElement(this, { kind: 'control' })
    },
})
</script>
