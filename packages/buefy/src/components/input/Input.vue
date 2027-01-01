<template>
    <div :class="controlPartClass" v-bind="rootAttrs">
        <template v-if="lazy">
            <input
                v-if="type !== 'textarea'"
                ref="input"
                :class="[inputPartClass, customClass]"
                :type="newType"
                :autocomplete="newAutocomplete"
                :maxlength="maxlength"
                v-model.lazy="computedValue"
                v-bind="fallthroughAttrs"
                @input="onInput"
                @change="onChange"
                @blur="onBlur"
                @focus="onFocus" />

            <textarea
                v-else
                ref="textarea"
                :class="[inputPartClass, customClass]"
                :maxlength="maxlength"
                v-model.lazy="computedValue"
                v-bind="fallthroughAttrs"
                @input="onInput"
                @change="onChange"
                @blur="onBlur"
                @focus="onFocus" />
        </template>
        <template v-else>
            <input
                v-if="type !== 'textarea'"
                ref="input"
                :class="[inputPartClass, customClass]"
                :type="newType"
                :autocomplete="newAutocomplete"
                :maxlength="maxlength"
                v-model="computedValue"
                v-bind="fallthroughAttrs"
                @input="onInput"
                @change="onChange"
                @blur="onBlur"
                @focus="onFocus" />

            <textarea
                v-else
                ref="textarea"
                :class="[inputPartClass, customClass]"
                :maxlength="maxlength"
                v-model="computedValue"
                v-bind="fallthroughAttrs"
                @input="onInput"
                @change="onChange"
                @blur="onBlur"
                @focus="onFocus" />
        </template>

        <b-icon
            v-if="icon"
            :icon="icon"
            :pack="iconPack"
            :size="iconSize"
            v-bind="{
                ...leftIconPartAttrs,
                ...(iconClickable && getButtonAttrs(ariaIconLabel || getIconName(icon))),
            }"
            @mousedown="keepFocus($event, iconClickable)"
            @keydown.enter.space="onIconKeydown"
            @keyup.enter.space="onIconKeyup"
            @click="iconClick('icon-click', $event)" />

        <b-icon
            v-if="!loading && hasIconRight && rightIcon"
            :icon="rightIcon"
            :pack="iconPack"
            :size="iconSize"
            :type="rightIconType"
            both
            v-bind="{ ...rightIconPartAttrs, ...rightIconAttrs() }"
            @mousedown="keepFocus($event, passwordReveal || iconRightClickable)"
            @keydown.enter.space="onIconKeydown"
            @keyup.enter.space="onIconKeyup"
            @click="rightIconClick" />

        <small v-if="maxlength && hasCounter && type !== 'number'" :class="counterPartClass">
            {{ valueLength }} / {{ maxlength }}
        </small>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import BIcon from '../icon/Icon.vue'
import { currentConfig, getConfig } from '../../utils/appConfig'
import { inputTexts, textsOf } from '../../utils/texts'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { localeProp, useFormElementMixin } from '../../utils/FormElementMixin'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { PartState } from '../../utils/cssAdapter'
import { findStatusColor } from '../../utils/helpers'
import { trackElement } from '../../utils/knownElements'

export default defineComponent({
    name: 'BInput',
    components: { BIcon },
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement | HTMLTextAreaElement>()],
    props: {
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        modelValue: {
            type: [Number, String] as PropType<string | number | undefined | null>,
        },
        type: {
            type: String,
            default: 'text',
        },
        lazy: {
            type: Boolean,
            default: false,
        },
        passwordReveal: Boolean,
        iconClickable: Boolean,
        hasCounter: {
            type: Boolean,
            default: () => currentConfig().defaultInputHasCounter,
        },
        customClass: {
            type: String,
            default: '',
        },
        iconRight: String,
        iconRightClickable: Boolean,
        iconRightType: String,
        /** Name of a clickable `icon` for screen readers. The name of the icon if it is missing. */
        ariaIconLabel: String,
        /** Name of a clickable `iconRight` for screen readers, like `ariaIconLabel`. */
        ariaIconRightLabel: String,
        /** Has to fit both states: screen readers add whether the button is pressed. */
        ariaPasswordRevealLabel: {
            type: String,
            default: () => textsOf(currentConfig(), 'input', inputTexts).showPassword,
        },
        // Native options to use in HTML5 validation
        autocomplete: String,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'icon-click': (event: MouseEvent) => true,
        'icon-right-click': (event: MouseEvent) => true,
        'update:modelValue': (value: string | number | undefined) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newValue: this.modelValue,
            newType: this.type,
            newAutocomplete:
                this.autocomplete || getConfig(this.$.appContext).defaultInputAutocomplete,
            isPasswordVisible: false,
            isIconKeyDown: false,
            _elementRef: this.type === 'textarea' ? 'textarea' : 'input',
        }
    },
    computed: {
        controlPartClass(): unknown {
            return this.buefyClass('input.control', ['control', this.rootClasses])
        },
        inputPartClass(): unknown {
            const multiline = this.type === 'textarea'
            const classes = [multiline ? 'textarea' : 'input', this.inputClasses]
            return this.buefyClass('input', classes)
        },
        leftIconPartAttrs(): object {
            const clickable = this.iconClickable
            const classes = ['is-left', { 'is-clickable': clickable }]
            return getRootPartAttrs(this, 'input.icon', classes, {
                side: 'left',
                clickable,
            })
        },
        rightIconPartAttrs(): object {
            const clickable = this.passwordReveal || this.iconRightClickable
            const classes = ['is-right', { 'is-clickable': clickable }]
            return getRootPartAttrs(this, 'input.icon', classes, {
                side: 'right',
                clickable,
            })
        },
        counterPartClass(): unknown {
            const classes = ['help counter', { 'is-invisible': !this.isFocused }]
            return this.buefyClass('input.counter', classes, { visible: !!this.isFocused })
        },
        computedValue: {
            get() {
                return this.newValue
            },
            set(value: string | number | undefined) {
                this.newValue = value
                this.$emit('update:modelValue', value)
            },
        },
        rootClasses() {
            return [
                this.iconPosition,
                this.size,
                {
                    'is-expanded': this.expanded,
                    'is-loading': this.loading,
                    'is-clearfix': !this.hasMessage,
                },
            ]
        },
        inputClasses() {
            return [this.statusType, this.size, { 'is-rounded': this.rounded }]
        },
        hasIconRight() {
            return (
                this.passwordReveal ||
                this.loading ||
                (this.statusIcon && this.statusTypeIcon) ||
                this.iconRight
            )
        },
        rightIcon() {
            if (this.passwordReveal) {
                return this.passwordVisibleIcon
            } else if (this.iconRight) {
                return this.iconRight
            }
            return this.statusTypeIcon
        },
        rightIconType() {
            if (this.passwordReveal) {
                return 'is-primary'
            } else if (this.iconRight) {
                return this.iconRightType || undefined
            }
            return this.statusType
        },

        /*
         * Position of the icon or if it's both sides.
         */
        iconPosition() {
            let iconClasses = ''

            if (this.icon) {
                iconClasses += 'has-icons-left '
            }

            if (this.hasIconRight) {
                iconClasses += 'has-icons-right'
            }

            return iconClasses
        },

        /*
         * Icon name (MDI) based on the type.
         */
        statusTypeIcon() {
            switch (findStatusColor(this.statusType)) {
                case 'is-success':
                    return 'check'
                case 'is-danger':
                    return 'alert-circle'
                case 'is-info':
                    return 'information'
                case 'is-warning':
                    return 'alert'
                default:
                    return undefined
            }
        },

        /*
         * Check if have any message prop from parent if it's a Field.
         */
        hasMessage() {
            return !!this.statusMessage
        },

        /*
         * Current password-reveal icon name.
         */
        passwordVisibleIcon() {
            return !this.isPasswordVisible ? 'eye' : 'eye-off'
        },
        /*
         * Get value length
         */
        valueLength() {
            if (typeof this.computedValue === 'string') {
                return Array.from(this.computedValue).length
            } else if (typeof this.computedValue === 'number') {
                return this.computedValue.toString().length
            }
            return 0
        },
    },
    watch: {
        /*
         * When v-model is changed:
         *   1. Set internal value.
         *   2. Validate it if the value came from outside;
         *      i.e., not equal to computedValue
         */
        modelValue(value) {
            const fromOutside = this.computedValue != value // eslint-disable-line eqeqeq
            this.newValue = value
            if (fromOutside) {
                // validation must wait for DOM updated
                this.$nextTick(() => {
                    !this.isValid && this.checkHtml5Validity()
                })
            }
        },
        type(type) {
            this.newType = type
            this.$data._elementRef = type === 'textarea' ? 'textarea' : 'input'
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'input'> {
            return {
                type: this.statusType,
                size: this.size,
                rounded: this.rounded,
                multiline: this.type === 'textarea',
                expanded: this.expanded,
                loading: this.loading,
                hasIconLeft: !!this.icon,
                hasIconRight: !!this.hasIconRight,
                hasMessage: this.hasMessage,
            }
        },
        /*
         * Toggle the visibility of a password-reveal input
         * by changing the type and focus the input right away.
         */
        togglePasswordVisibility() {
            this.isPasswordVisible = !this.isPasswordVisible
            this.newType = this.isPasswordVisible ? 'text' : 'password'

            this.$nextTick(this.focusUnlessOnIcon)
        },

        /**
         * A click goes on in the input. The keyboard stays at the icon, unless the press removed it,
         * so that the user can press it again and a screen reader tells its new state.
         */
        focusUnlessOnIcon() {
            // in a custom element, the document only knows that the focus is somewhere in there
            const { activeElement } = this.$el.getRootNode() as Document | ShadowRoot
            const isOnIcon =
                activeElement?.matches('[role="button"], .is-clickable') &&
                this.$el.contains(activeElement)
            if (!isOnIcon) this.focus()
        },

        /** Not a computed property, because `$attrs` isn't reactive. */
        getButtonAttrs(name: string | undefined) {
            const { disabled } = this.$attrs
            const isDisabled = disabled != null && disabled !== false
            return {
                role: 'button',
                tabindex: isDisabled ? undefined : 0,
                'aria-label': name,
                'aria-disabled': isDisabled || undefined,
            }
        },

        /** Better than a button without a name. Apps should set a label in their language. */
        getIconName(icon: string | undefined) {
            return icon?.replace(/[-_]+/g, ' ')
        },

        rightIconAttrs() {
            if (this.passwordReveal) {
                return {
                    ...this.getButtonAttrs(this.ariaPasswordRevealLabel),
                    'aria-pressed': this.isPasswordVisible,
                }
            }
            // Without `iconRight`, this is the icon of the status. A click still emits
            // `icon-right-click`, but it only shows something, so it is no button.
            if (!this.iconRightClickable || !this.iconRight) return {}
            return this.getButtonAttrs(this.ariaIconRightLabel || this.getIconName(this.iconRight))
        },

        onIconKeydown(event: KeyboardEvent) {
            // Space would scroll the page
            event.preventDefault()
            if (!event.repeat) this.isIconKeyDown = true
        },

        /**
         * Not at the `keydown`: the press can move the focus to the input, and the `keyup` of Enter
         * would then open the menu of a picker.
         */
        onIconKeyup(event: KeyboardEvent) {
            if (!this.isIconKeyDown) return
            this.isIconKeyDown = false
            // a real click, because the listeners of apps expect a MouseEvent
            ;(event.currentTarget as HTMLElement).click()
        },

        /*
         * Pressing a clickable icon would take the focus from the input, firing
         * `blur` and then `focus` once the click hands it back (#3873).
         */
        keepFocus(event: MouseEvent, isClickable: boolean) {
            if (isClickable) event.preventDefault()
        },

        iconClick(emit: 'icon-click' | 'icon-right-click', event: MouseEvent) {
            // $emit is overloaded for each of icon-click and icon-right-click
            // but not for both icon-click | icon-right-click
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            this.$emit(emit as any, event)
            this.$nextTick(this.focusUnlessOnIcon)
        },

        rightIconClick(event: MouseEvent) {
            if (this.passwordReveal) {
                this.togglePasswordVisibility()
            } else if (this.iconRightClickable) {
                this.iconClick('icon-right-click', event)
            }
        },

        onInput() {
            if (!this.lazy) {
                this.revalidate()
            }
        },

        onChange() {
            if (this.lazy) {
                this.revalidate()
            }
        },

        revalidate() {
            !this.isValid && this.checkHtml5Validity()
        },
    },
    created() {
        trackElement(this, { kind: 'control' })
    },
})
</script>
