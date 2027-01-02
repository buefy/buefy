<template>
    <transition
        :name="animation"
        @after-enter="afterEnter"
        @before-leave="beforeLeave"
        @after-leave="afterLeave">
        <div
            v-if="isActive"
            :class="[rootPartClass, customClass]"
            :aria-labelledby="nameId"
            v-trap-focus="trapFocus"
            :tabindex="trapFocus ? -1 : undefined"
            :role="ariaRole"
            :aria-label="ariaLabel"
            :aria-modal="ariaModal || undefined">
            <div
                :class="buefyClass('dialog.background', 'modal-background')"
                @click="cancel('outside')" />
            <div
                :class="[
                    buefyClass('dialog.card', 'modal-card animation-content'),
                    customContentClass,
                ]">
                <header :class="buefyClass('dialog.header', 'modal-card-head')" v-if="title">
                    <p :class="buefyClass('dialog.title', 'modal-card-title')" :id="nameId">
                        {{ title }}
                    </p>
                </header>

                <section :class="bodyPartClass">
                    <div :class="buefyClass('dialog.layout', 'media')">
                        <div
                            :class="buefyClass('dialog.icon-box', 'media-left')"
                            v-if="hasIcon && (icon || iconByType)">
                            <b-icon
                                v-bind="iconPartAttrs"
                                :icon="icon ? icon : iconByType!"
                                :pack="iconPack"
                                :type="type"
                                :both="!icon"
                                size="is-large" />
                        </div>
                        <div :class="buefyClass('dialog.content', 'media-content')">
                            <p :id="title ? undefined : nameId">
                                <template v-if="$slots.default">
                                    <slot />
                                </template>
                                <template v-else>
                                    <!-- eslint-disable-next-line vue/no-v-html -->
                                    <div v-html="message" />
                                </template>
                            </p>

                            <div v-if="hasInput" :class="buefyClass('dialog.field', 'field')">
                                <div :class="buefyClass('dialog.control', 'control')">
                                    <input
                                        v-model="prompt"
                                        ref="input"
                                        :class="inputPartClass"
                                        v-bind="safeInputAttrs"
                                        @compositionstart="isCompositing = true"
                                        @compositionend="isCompositing = false"
                                        @keydown.enter="isLoading || confirm()" />
                                </div>
                                <p :class="buefyClass('dialog.error', 'help is-danger')">
                                    {{ validationMessage }}
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <footer :class="buefyClass('dialog.footer', 'modal-card-foot')">
                    <div :class="buefyClass('dialog.buttons', 'buttons')">
                        <b-button
                            v-if="showCancel"
                            v-bind="getButtonPartAttrs('cancel')"
                            ref="cancelButton"
                            :disabled="isLoading"
                            @click="cancel('button')">
                            {{ cancelText }}
                        </b-button>
                        <b-button
                            v-bind="getButtonPartAttrs('confirm')"
                            :type="type"
                            ref="confirmButton"
                            :loading="isLoading"
                            @click="confirm">
                            {{ confirmText }}
                        </b-button>
                    </div>
                </footer>
            </div>
        </div>
    </transition>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType, VNode } from 'vue'

import trapFocus from '../../directives/trapFocus'
import BIcon from '../icon/Icon.vue'
import Modal from '../modal/Modal.vue'
import BButton from '../button/Button.vue'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { dialogTexts, textsOf } from '../../utils/texts'
import { createId } from '../../utils/createId'
import { findStatusColor, removeElement } from '../../utils/helpers'
import { isClosedBeforeMounted, startClosing } from '../../utils/closeGuard'
import { getInitialFocus, setInitialFocus } from '../../utils/overlayFocus'
import { moveOffPage, moveToEnd } from '../../utils/overlayBase'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import type { ExtractComponentProps } from '../../utils/helpers'

type BButtonInstance = InstanceType<typeof BButton>

const Dialog = defineComponent({
    name: 'BDialog',
    components: {
        BIcon,
        BButton,
    },
    directives: {
        trapFocus,
    },
    extends: Modal,
    props: {
        /** @deprecated Has no effect on a dialog. Use BModal to show a component. */
        component: [Object, Function, String],
        /** @deprecated Has no effect on a dialog. Use `message` or the default slot. */
        content: {
            type: [String, Object, Array] as PropType<string | VNode | (string | VNode)[]>,
        },
        /** @deprecated Has no effect on a dialog. Use BModal to show a component. */
        props: Object,
        /** @deprecated Has no effect on a dialog. Use BModal to show a component. */
        events: {
            type: Object,
            default() {
                return {}
            },
        },
        /**
         * @deprecated Has no effect on a dialog. Put a class in `custom-content-class`, and set the
         * width in CSS: `.dialog .modal-card.my-width { width: 800px; max-width: calc(100% - 40px) }`
         */
        width: {
            type: [String, Number],
            default: 960,
        },
        /** @deprecated Has no effect. A dialog is always a modal card. */
        hasModalCard: Boolean,
        /** @deprecated Has no effect on a dialog. Use BModal for a full screen. */
        fullScreen: Boolean,
        /**
         * @deprecated Has no effect on a dialog. It always focuses its field or a button, which
         * `focus-on` chooses.
         */
        autoFocus: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultAutoFocus
            },
        },
        /** @deprecated Has no effect. A dialog has no close button. */
        closeButtonAriaLabel: {
            type: String,
            default: 'close',
        },
        /** @deprecated Has no effect. A dialog always removes its content when it closes. */
        destroyOnHide: {
            type: Boolean,
            default: true,
        },
        /** @deprecated Has no effect on a dialog. */
        renderOnMounted: {
            type: Boolean,
            default: false,
        },
        customClass: {
            type: String,
            default: '',
        },
        customContentClass: {
            type: [String, Array, Object],
            default: '',
        },
        title: String,
        message: [String, Array],
        icon: String,
        iconPack: String,
        hasIcon: Boolean,
        type: {
            type: String,
            default: 'is-primary',
        },
        size: String,
        confirmText: {
            type: String,
            default: () => {
                const config = currentConfig()
                return (
                    config.defaultDialogConfirmText ||
                    textsOf(config, 'dialog', dialogTexts).confirm
                )
            },
        },
        cancelText: {
            type: String,
            default: () => {
                const config = currentConfig()
                return (
                    config.defaultDialogCancelText || textsOf(config, 'dialog', dialogTexts).cancel
                )
            },
        },
        hasInput: Boolean, // Used internally to know if it's prompt
        inputAttrs: {
            type: Object,
            default: () => ({}),
        },
        confirmCallback: {
            // I was not able to figure out how to specify the "self" type here
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            type: Function as PropType<(value: string, dialog: any) => void>,
            default: () => {},
        },
        closeOnConfirm: {
            type: Boolean,
            default: true,
        },
        container: {
            type: String,
            default: () => {
                return currentConfig().defaultContainerElement
            },
        },
        focusOn: {
            type: String,
            default: 'confirm',
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any */
        // second parameter is the dialog instance but typed any
        // because I was not able to figure out how to specify the "self" type here
        confirm: (value: string, dialog: any) => true,
        'update:modelValue': (active: boolean) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any */
        close: () => true,
        // emitted by the transition hooks inherited from BModal
        'after-enter': () => true,
        'after-leave': () => true,
    },
    data() {
        const prompt = this.hasInput ? this.inputAttrs.value || '' : ''

        return {
            prompt,
            isActive: false,
            validationMessage: '',
            isCompositing: false,
            isLoading: false,
            _nameId: undefined as string | undefined,
        }
    },
    computed: {
        /**
         * Id of the title, or else of the message, which name the dialog for screen readers. An
         * `aria-label` of the app would lose against it, and an element without a role must not
         * have a name.
         */
        nameId(): string | undefined {
            return this.ariaRole && !this.ariaLabel ? this.$data._nameId : undefined
        },
        // `safeInputAttrs` is a shallow copy of `inputAttrs` except for `value`
        // `value` should not be specified to `v-bind` of the input element
        // because it inhibits `v-model` of the input on Vue 3
        safeInputAttrs() {
            const attrs = { ...this.inputAttrs }
            delete attrs.value
            if (typeof attrs.required === 'undefined') {
                attrs.required = true
            }
            return attrs
        },
        dialogClass() {
            return [
                this.size,
                {
                    'has-custom-container': this.container !== null,
                },
            ]
        },
        // also in place of the one of BModal, whose parts a dialog doesn't have
        rootPartClass(): CssClasses {
            return this.buefyClass('dialog', ['dialog modal is-active', this.dialogClass])
        },
        bodyPartClass(): CssClasses {
            const classes = { 'is-titleless': !this.title, 'is-flex': this.hasIcon }
            return this.buefyClass('dialog.body', ['modal-card-body', classes])
        },
        iconPartAttrs() {
            return getRootPartAttrs(this, 'dialog.icon', undefined)
        },
        inputPartClass(): CssClasses {
            const classes = ['input', { 'is-danger': this.validationMessage }]
            return this.buefyClass('dialog.input', classes)
        },
        /*
         * Icon name (MDI) based on the type.
         */
        iconByType() {
            switch (findStatusColor(this.type)) {
                case 'is-info':
                    return 'information'
                case 'is-success':
                    return 'check-circle'
                case 'is-warning':
                    return 'alert'
                case 'is-danger':
                    return 'alert-circle'
                default:
                    return null
            }
        },
        showCancel() {
            return this.cancelOptions.indexOf('button') >= 0
        },
    },
    methods: {
        buefyClass,
        getButtonPartAttrs(action: 'confirm' | 'cancel') {
            return getRootPartAttrs(this, 'dialog.button', undefined, action)
        },
        moveToContainer() {
            moveToEnd(this.$el, this.container)
        },

        /*
         * If it's a prompt Dialog, validate the input.
         * Call the confirmCallback prop (function) and close the Dialog.
         */
        confirm() {
            // ignore repeated clicks while the dialog is closing (leave transition)
            if (!this.isActive) return
            const input = this.$refs.input as HTMLInputElement
            if (input != null) {
                if (this.isCompositing) return
                if (!input.checkValidity()) {
                    this.validationMessage = input.validationMessage
                    this.$nextTick(() => input.select())
                    return
                }
            }
            this.$emit('confirm', this.prompt, this)
            this.confirmCallback(this.prompt, this)
            if (this.closeOnConfirm) this.close()
        },

        /*
         * Close the Dialog.
         */
        close() {
            // only so that mounted() knows: a dialog in a template can close more than once
            startClosing(this)
            this.isLoading = false
            // lets the programmatic API unmount its app on every close path (#4398)
            this.$emit('close')
            this.$emit('update:modelValue', false)
        },

        /*
         * Start the Loading.
         */
        startLoading() {
            this.isLoading = true
        },

        /*
         * Cancel the Loading.
         */
        cancelLoading() {
            this.isLoading = false
        },
    },
    created() {
        setInitialFocus(this, () => {
            const { input, cancelButton, confirmButton } = this.$refs
            if (this.hasInput) return input as HTMLInputElement
            const isCancel = this.focusOn === 'cancel' && this.showCancel
            return ((isCancel ? cancelButton : confirmButton) as BButtonInstance | undefined)?.$el
        })
    },
    beforeMount() {
        // Insert the Dialog component in the element container
        if (typeof window !== 'undefined') {
            this.$nextTick(() => {
                // rendered and removed in the same flush
                if (isUnmounting(this)) return
                this.moveToContainer()
            })
        }
    },
    mounted() {
        // a dialog is never a part of the HTML of a server, so it has the id from the start
        this.$data._nameId = createId('b-dialog')
        const focus = () => {
            // already closed (e.g. close() right after open()): the buttons are gone (#4416)
            if (!this.isActive || isUnmounting(this)) return
            getInitialFocus(this)?.focus()
        }
        if (!isClosedBeforeMounted(this)) {
            this.isActive = true
            this.$nextTick(focus)
        }
        // From here on, `v-model` closes it and opens it again. Not in `watch`, which would also see
        // the first time, and take the focus from an app that moved it in the meantime.
        this.$watch('isActive', (value: boolean) => {
            if (isUnmounting(this)) return
            if (!value) {
                this.isLoading = false
                this.isCompositing = false
                this.validationMessage = ''
                return
            }
            this.prompt = this.hasInput ? this.inputAttrs.value || '' : ''
            // Before Vue renders it in the place of the comment that it left behind, so that it
            // covers what has opened since. On a page that `<keep-alive>` hides, activated() does it.
            if (!this.$data._isDeactivated) this.moveToContainer()
            this.$nextTick(focus)
        })
    },
    activated() {
        if (isUnmounting(this)) return
        this.moveToContainer()
    },
    deactivated() {
        moveOffPage(this.$el)
    },
    beforeUnmount() {
        markUnmounting(this)
    },
    unmounted() {
        // Vue only removes the top element of what it unmounts, and this one is
        // no longer inside of it
        removeElement(this.$el)
    },
})

export type DialogProps = ExtractComponentProps<typeof Dialog>

export default Dialog
</script>
