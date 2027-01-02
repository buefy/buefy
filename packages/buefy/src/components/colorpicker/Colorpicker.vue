<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <b-dropdown
            v-if="!isMobile || inline"
            ref="dropdown"
            :position="position"
            :expanded="expanded"
            :disabled="disabled"
            :inline="inline"
            :mobile-modal="mobileModal"
            :trap-focus="trapFocus"
            :aria-role="ariaRole"
            :append-to-body="appendToBody"
            :render-on-open="renderOnOpen"
            append-to-body-copy-parent
            :keyboard-navigation="false"
            @active-change="onActiveChange"
            @mousedown.capture="onTriggerMousedown"
            @click.capture="cancelOpenOnFocus"
            @focus.capture="onTriggerFocus">
            <template #trigger v-if="!inline">
                <slot name="trigger">
                    <b-button
                        ref="button"
                        :size="size"
                        :icon-left="icon"
                        :icon-pack="iconPack"
                        :loading="loading"
                        :rounded="rounded || undefined"
                        v-bind="inputAttrs"
                        :style="[
                            triggerStyle,
                            loading && { '--colorpicker-loading-color': triggerStyle.color },
                        ]"
                        :expanded="expanded"
                        :disabled="disabled">
                        <span :class="buefyClass('colorpicker.value', 'color-name')">{{
                            colorFormatter(computedValue)
                        }}</span>
                    </b-button>
                </slot>
            </template>

            <b-dropdown-item
                :disabled="disabled"
                :inert="disabled || undefined"
                :focusable="focusable"
                custom
                v-bind="panelPartAttrs">
                <div>
                    <header :class="buefyClass('colorpicker.header', 'colorpicker-header')">
                        <slot name="header" />
                    </header>
                    <div :class="buefyClass('colorpicker.content', 'colorpicker-content')">
                        <b-colorpicker-h-s-l-representation-square
                            v-if="representation === 'square'"
                            :value="computedValue"
                            @input="updateColor" />
                        <b-colorpicker-h-s-l-representation-triangle
                            v-else
                            :value="computedValue"
                            @input="updateColor" />
                    </div>
                </div>
                <footer :class="buefyClass('colorpicker.footer', 'colorpicker-footer')">
                    <b-colorpicker-alpha-slider
                        v-if="alpha"
                        :value="computedValue.alpha"
                        @input="updateAlpha"
                        :color="computedValue" />
                    <slot name="footer" :color="computedValue">
                        <b-field v-bind="fieldsPartAttrs" grouped>
                            <b-field horizontal :label="buefyTexts.redShort">
                                <b-input
                                    type="number"
                                    v-model.number="computedValue.red"
                                    :disabled="disabled || undefined"
                                    :status-icon="statusIcon"
                                    @update:model-value="updateRGB"
                                    size="is-small"
                                    :aria-label="buefyTexts.red" />
                            </b-field>
                            <b-field horizontal :label="buefyTexts.greenShort">
                                <b-input
                                    type="number"
                                    v-model.number="computedValue.green"
                                    :disabled="disabled || undefined"
                                    :status-icon="statusIcon"
                                    @update:model-value="updateRGB"
                                    size="is-small"
                                    :aria-label="buefyTexts.green" />
                            </b-field>
                            <b-field horizontal :label="buefyTexts.blueShort">
                                <b-input
                                    type="number"
                                    v-model.number="computedValue.blue"
                                    :disabled="disabled || undefined"
                                    :status-icon="statusIcon"
                                    @update:model-value="updateRGB"
                                    size="is-small"
                                    :aria-label="buefyTexts.blue" />
                            </b-field>
                        </b-field>
                    </slot>
                </footer>
            </b-dropdown-item>
        </b-dropdown>

        <b-input
            v-else
            ref="input"
            autocomplete="off"
            v-bind="inputAttrs"
            type="color"
            :model-value="computedValue.toString('hex')"
            :size="size"
            :icon="icon"
            :icon-pack="iconPack"
            :rounded="rounded"
            :loading="loading"
            :status-icon="statusIcon"
            :disabled="disabled || undefined"
            :compat-fallthrough="false"
            :use-html5-validation="useHtml5Validation"
            :validation-message="validationMessage"
            @update:model-value="updateNativeColor"
            @focus="onFocus"
            @blur="onBlur" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { DefineComponent, PropType } from 'vue'

import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import FormElementMixin, { localeProp } from '../../utils/FormElementMixin'
import { isMobile } from '../../utils/helpers'
import { currentConfig, getConfig, withConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { isFocusReturning } from '../../utils/overlayFocus'
import { textsOf, colorpickerTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import { endTakeover, isLikeServer, startTakeover } from '../../utils/ssr'
import Color from '../../utils/color'
import type { Rgb } from '../../utils/color'

import BButton from '../button/Button.vue'
import BDropdown from '../dropdown/Dropdown.vue'
import BDropdownItem from '../dropdown/DropdownItem.vue'
import BInput from '../input/Input.vue'
import BField from '../field/Field.vue'

import BColorpickerHSLRepresentationTriangle from './ColorpickerHSLRepresentationTriangle.vue'
import BColorpickerHSLRepresentationSquare from './ColorpickerHSLRepresentationSquare.vue'
import BColorpickerAlphaSlider from './ColorpickerAlphaSlider.vue'

type BDropdownInstance = InstanceType<typeof BDropdown>

// Interface of the `Colorpicker` component.
// Gives a separate definition to avoid circular dependencies.
// TODO: we have to learn about which properties are to be exposed to the
// implementors of custom `ColorFormatter`, and `ColorParser`.
/* eslint-disable @typescript-eslint/no-empty-object-type */
export type IColorpicker = Omit<
    DefineComponent<
        {}, // P(rops)
        {}, // B (raw bindings)
        {}, // D(ata)
        {}, // C(omputed)
        {} // M(ethods)
    >,
    '$emit'
> // default E(mits) type parameter would causes a `$emit` discrepancy
/* eslint-enable @typescript-eslint/no-empty-object-type */

export type ColorFormatter = (color: Color, vm?: IColorpicker) => string
export type ColorParser = (color: string | Rgb, vm?: IColorpicker) => Color

const defaultColorFormatter: ColorFormatter = (color) => {
    // from 0 to 255
    if (color.alpha < 255) {
        return color.toString('hexa')
    } else {
        return color.toString('hex')
    }
}

const defaultColorParser: ColorParser = (color) => {
    return Color.parse(color)
}

// the options of the app are used if they are set
const configuredColorFormatter: (color: Color, vm?: IColorpicker) => string = withConfig(
    (config, color: Color, vm?: IColorpicker) => {
        if (typeof config.defaultColorFormatter === 'function') {
            return config.defaultColorFormatter(color)
        } else {
            return defaultColorFormatter(color, vm)
        }
    },
)

const configuredColorParser: (color: string, vm?: IColorpicker) => Color | null = withConfig(
    (config, color: string, vm?: IColorpicker) => {
        if (typeof config.defaultColorParser === 'function') {
            return config.defaultColorParser(color)
        } else {
            return defaultColorParser(color, vm)
        }
    },
)

export default defineComponent({
    name: 'BColorpicker',
    components: {
        BColorpickerHSLRepresentationTriangle,
        BColorpickerHSLRepresentationSquare,
        BColorpickerAlphaSlider,
        BInput,
        BField,
        BButton,
        BDropdown,
        BDropdownItem,
    },
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="inputAttrs" forwarding above.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin, FormElementMixin],
    inheritAttrs: false,
    provide() {
        return {
            $colorpicker: this,
        }
    },
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        modelValue: {
            type: [String, Object] as PropType<string | Rgb>,
            validator(value: string | Rgb) {
                return (
                    typeof value === 'string' ||
                    (typeof value === 'object' &&
                        typeof value.red === 'number' &&
                        typeof value.green === 'number' &&
                        typeof value.blue === 'number')
                )
            },
        },
        mobileNative: {
            type: Boolean,
            default: false,
        },
        representation: {
            type: String,
            default: 'triangle',
            validator(value: string) {
                return ['triangle', 'square'].some((r) => r === value)
            },
        },
        inline: Boolean,
        disabled: Boolean,
        horizontalColorPicker: {
            type: Boolean,
            default: false,
        },
        colorFormatter: {
            type: Function as PropType<ColorFormatter>,
            default: configuredColorFormatter,
        },
        colorParser: {
            type: Function as PropType<ColorParser>,
            default: configuredColorParser,
        },
        alpha: {
            type: Boolean,
            default: false,
        },
        expanded: Boolean,
        position: String,
        mobileModal: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerMobileModal,
        },
        focusable: {
            type: Boolean,
            default: true,
        },
        trapFocus: {
            type: Boolean,
            default: () => currentConfig().defaultTrapFocus,
        },
        openOnFocus: Boolean,
        /** @deprecated Has no effect. The colorpicker stays open while a color is picked. */
        closeOnClick: Boolean,
        appendToBody: Boolean,
        /** Whether the colors are left out until the picker opens for the first time. */
        renderOnOpen: {
            type: Boolean,
            default: () => currentConfig().defaultRenderOnOpen,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'active-change': (_active: boolean) => true,
        'update:modelValue': (_value: Color) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            color: this.parseColor(this.modelValue),
            isPointerFocus: false,
            pointerFocusTimer: undefined as ReturnType<typeof setTimeout> | undefined,
            openOnFocusTimer: undefined as ReturnType<typeof setTimeout> | undefined,
            _elementRef: 'input',
        }
    },
    computed: {
        rootPartClass(): CssClasses {
            const classes = ['colorpicker control', this.size, { 'is-expanded': this.expanded }]
            return this.buefyClass('colorpicker', classes)
        },
        panelPartAttrs(): object {
            const classes = { 'dropdown-horizontal-colorpicker': this.horizontalColorPicker }
            return getRootPartAttrs(this, 'colorpicker.panel', classes)
        },
        fieldsPartAttrs(): object {
            return getRootPartAttrs(this, 'colorpicker.fields', 'colorpicker-fields')
        },
        buefyTexts(): BuefyTexts['colorpicker'] {
            return textsOf(getConfig(this.$.appContext), 'colorpicker', colorpickerTexts)
        },
        // attributes for the trigger button or the native input, like in the other
        // pickers: without `value`, and built from $attrs to follow its changes. Bound after the
        // props of the button, so that an app can still set those itself, such as `icon-left`
        inputAttrs() {
            /* eslint-disable @typescript-eslint/no-unused-vars */
            const { value: _, ...attrs } = this.$attrs
            if (!this.compatFallthrough) return attrs
            const { style: _1, class: _2, id: _3, ...rest } = attrs
            /* eslint-enable @typescript-eslint/no-unused-vars */
            return this.isIdForInput ? { ...rest, id: attrs.id } : rest
        },
        computedValue: {
            set(value: string | Rgb) {
                this.color = this.parseColor(value)
            },
            get() {
                return this.color
            },
        },
        background() {
            if (this.alpha) {
                return `linear-gradient(
                    45deg,
                    ${this.computedValue.toString('hex')} 50%,
                    ${this.computedValue.toString('hexa')} 50%
                )`
            } else {
                const hex = this.computedValue.toString('hex')
                return `linear-gradient(
                    45deg,
                    ${hex} 50%,
                    ${hex} 50%
                )`
            }
        },
        triggerStyle() {
            const { red, green, blue } = this.computedValue
            const light = red * 0.299 + green * 0.587 + blue * 0.114 > 186

            return {
                backgroundColor: '#ffffff',
                backgroundImage: `
                    ${this.background},
                    linear-gradient(45deg, #c7c7c7 25%, transparent 25%, transparent 75%, #c7c7c7 75%, #c7c7c7),
                    linear-gradient(45deg, #c7c7c7 25%, transparent 25%, transparent 75%, #c7c7c7 75%, #c7c7c7)
                `,
                backgroundSize: '100% 100%, 16px 16px, 16px 16px',
                backgroundPosition: '0 0, 8px 8px, 0 0',
                color: light ? '#000000' : '#FFFFFF',
                // Bulma hides the text of a loading button, but not its shadow
                textShadow: this.loading ? 'none' : `0 0 2px ${light ? '#FFFFFFAA' : '#000000AA'}`,
            }
        },

        isMobile() {
            const isNative = this.mobileNative && isMobile.any()
            // a server doesn't know the device, and renders the dropdown (#4651)
            return isNative && !this.inline && isLikeServer(this) ? false : isNative
        },

        ariaRole() {
            if (!this.inline) {
                return 'dialog'
            } else {
                return undefined
            }
        },
    },
    watch: {
        disabled(value) {
            const dropdown = this.$refs.dropdown as BDropdownInstance | undefined
            if (value && dropdown) dropdown.isActive = false
        },
        modelValue(value) {
            this.computedValue = value
        },
    },

    methods: {
        buefyClass,
        // from FieldControlMixin; none for an inline picker or a custom trigger
        getDescribedElements(): HTMLElement[] {
            const button = this.$refs.button as InstanceType<typeof BButton> | undefined
            const element = button ? (button.$el as HTMLElement) : this.getLabelTarget()
            return element ? [element] : []
        },
        // the default trigger is a button, and the native picker on mobile an input
        hasFallthroughInput(): boolean {
            return !this.inline && (!!this.isMobile || !this.$slots.trigger)
        },
        parseColor(color: string | Rgb | Color) {
            try {
                const parsed = this.colorParser(color)
                // the picker changes its color, so it can't be the object of the parent
                return Color.isColor(parsed) ? parsed.clone() : parsed
            } catch {
                return new Color()
            }
        },
        updateColor(value: Color) {
            if (this.disabled) return
            value.alpha = this.computedValue.alpha
            this.computedValue = value
            this.$emit('update:modelValue', value)
        },
        // the native picker has no transparency, so `updateColor` keeps the current one,
        // but a picker without a value starts with a transparent color
        updateNativeColor(value: string | number | undefined) {
            if (!this.modelValue) this.computedValue.alpha = 255
            this.updateColor(Color.parse(value))
        },
        updateAlpha(alpha: number) {
            if (this.disabled) return
            this.computedValue.alpha = alpha
            this.$emit('update:modelValue', this.computedValue)
        },
        updateRGB() {
            if (this.disabled) return
            this.$emit('update:modelValue', this.computedValue)
        },
        /*
         * Format color into string
         */
        formatValue(value: Color) {
            // FIXME: unused?
            return value ? this.colorFormatter(value, this) : null
        },

        /*
         * Open, close, or toggle the picker
         */
        togglePicker(active?: boolean) {
            const dropdown = this.$refs.dropdown as BDropdownInstance | undefined
            if (!dropdown) return
            dropdown.isActive = typeof active === 'boolean' ? active : !dropdown.isActive
        },

        /*
         * Whether the event comes from the trigger, the default button or
         * the `trigger` slot, rather than from the picker itself.
         */
        isTriggerEvent(event: Event) {
            const dropdown = this.$refs.dropdown as BDropdownInstance | undefined
            const trigger = dropdown?.$refs.trigger as Element | undefined
            return !!trigger && event.target instanceof Node && trigger.contains(event.target)
        },

        /*
         * A press focuses the trigger before its click, and the click already
         * toggles the dropdown, so opening on that focus would let the click
         * close the picker right away. Only keyboard or programmatic focus
         * opens it.
         */
        onTriggerMousedown(event: Event) {
            if (!this.openOnFocus || !this.isTriggerEvent(event)) return
            this.isPointerFocus = true
            clearTimeout(this.pointerFocusTimer)
            this.pointerFocusTimer = setTimeout(() => {
                this.isPointerFocus = false
            })
        },

        /*
         * Open the picker when the trigger gets focus with `open-on-focus`. A click on
         * the label focuses the trigger and then clicks it, so this waits for that
         * click: it opens the picker by itself, and would close an open one.
         */
        onTriggerFocus(event: Event) {
            if (!this.openOnFocus || this.disabled || this.isPointerFocus) return
            if (!this.isTriggerEvent(event) || isFocusReturning()) return
            // Escape returns the focus right before it closes the picker (#4709)
            if ((this.$refs.dropdown as BDropdownInstance).isActive) return
            this.cancelOpenOnFocus()
            this.openOnFocusTimer = setTimeout(() => {
                if (!this.disabled) this.togglePicker(true)
            })
        },

        cancelOpenOnFocus() {
            clearTimeout(this.openOnFocusTimer)
        },

        /*
         * Emit 'blur' event on dropdown is not active (closed)
         */
        onActiveChange(value: boolean) {
            if (!value) {
                this.onBlur()
            }
            /*
             * Emit 'active-change' when on dropdown active state change
             */
            this.$emit('active-change', value)
        },
    },
    beforeMount() {
        startTakeover(this)
    },
    mounted() {
        endTakeover(this)
    },
    beforeUnmount() {
        clearTimeout(this.pointerFocusTimer)
        this.cancelOpenOnFocus()
    },
})
</script>
