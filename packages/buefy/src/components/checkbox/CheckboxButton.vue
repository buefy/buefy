<template>
    <div class="control" :class="{ 'is-expanded': expanded }" v-bind="rootAttrs">
        <label
            class="b-checkbox checkbox button"
            ref="label"
            :class="[
                checked ? type : null,
                size,
                {
                    'is-disabled': disabled,
                    'is-focused': isFocused,
                },
            ]"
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
import { looseEqual } from '../../utils/looseEqual'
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
            const val = this.newValue
            if (Array.isArray(val)) {
                return val.some((item) => looseEqual(item, this.nativeValue))
            }
            if (val instanceof Set) return val.has(this.nativeValue)
            return looseEqual(val, true)
        },
    },
    created() {
        trackElement(this, { kind: 'control' })
    },
})
</script>
