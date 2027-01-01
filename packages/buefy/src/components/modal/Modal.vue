<template>
    <transition
        :name="animation"
        @after-enter="afterEnter"
        @before-leave="beforeLeave"
        @after-leave="afterLeave">
        <div
            v-if="!destroyed"
            v-show="isActive"
            :class="[rootPartClass, customClass]"
            v-trap-focus="trapFocus"
            tabindex="-1"
            :role="ariaRole"
            :aria-label="ariaLabel"
            :aria-modal="ariaModal || undefined">
            <div
                :class="buefyClass('modal.background', 'modal-background')"
                @click="cancel('outside')" />
            <div :class="[contentPartClass, customContentClass]" :style="customStyle">
                <component
                    v-if="component"
                    v-bind="props"
                    v-on="events"
                    :is="component"
                    :can-cancel="canCancel"
                    @close="close" />
                <template v-else-if="content">
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div v-html="content" />
                </template>
                <slot v-else :can-cancel="canCancel" :close="close" />
            </div>
            <button
                v-if="showX"
                v-show="!animating"
                :class="buefyClass('modal.close', 'modal-close is-large')"
                :aria-label="closeButtonAriaLabel"
                @click="cancel('x')" />
        </div>
    </transition>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType, VNode } from 'vue'

import trapFocus from '../../directives/trapFocus'
import { buefyClass } from '../../utils/cssAdapter'
import type { PartState } from '../../utils/cssAdapter'
import { removeElement } from '../../utils/helpers'
import type { ExtractComponentProps } from '../../utils/helpers'
import { closeMenusInside, isEscapeTarget, trackOverlay } from '../../utils/openOverlays'
import { hasInitialFocus, returnFocusOnClose } from '../../utils/overlayFocus'
import { listenForKeys, moveToEnd } from '../../utils/overlayBase'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import { acquireScrollLock, releaseScrollLock } from '../../utils/scrollLock'
import type { ScrollLockMode } from '../../utils/scrollLock'
import { currentConfig, getConfig } from '../../utils/appConfig'
import { modalTexts, textsOf } from '../../utils/texts'
import type { ModalCancellableOption } from '../../utils/config'
import { isClosedBeforeMounted, startClosing } from '../../utils/closeGuard'
import { findClosest, isKnown, trackElement } from '../../utils/knownElements'

const MODAL_SCROLLS = ['clip', 'keep'] as const
type ModalScroll = (typeof MODAL_SCROLLS)[number]

const MODAL_ARIA_ROLES = ['dialog', 'alertdialog'] as const
type ModalAriaRole = (typeof MODAL_ARIA_ROLES)[number]

const Modal = defineComponent({
    name: 'BModal',
    directives: {
        trapFocus,
    },
    provide() {
        // the label of a field around it isn't for the controls inside
        return { BLabelScope: this as unknown }
    },
    props: {
        modelValue: Boolean,
        component: [Object, Function, String],
        content: {
            type: [String, Object, Array] as PropType<string | VNode | (string | VNode)[]>,
        },
        programmatic: Boolean,
        /**
         * Selector of the element that a modal opened from code covers, instead of the page. Has no
         * effect without `programmatic`: a modal in a template stays where it is.
         */
        container: String,
        props: Object,
        events: {
            type: Object,
            default() {
                return {}
            },
        },
        width: {
            type: [String, Number],
            default: 960,
        },
        hasModalCard: Boolean,
        animation: {
            type: String,
            default: 'zoom-out',
        },
        canCancel: {
            type: [Array, Boolean] as PropType<boolean | ModalCancellableOption[]>,
            default: () => {
                return currentConfig().defaultModalCanCancel
            },
        },
        cancelCallback: {
            type: Function as PropType<(method: ModalCancellableOption) => void>,
            default: () => {},
        },
        scroll: {
            type: String as PropType<ModalScroll>,
            default: () => {
                return currentConfig().defaultModalScroll || 'clip'
            },
            validator: (value: unknown): value is ModalScroll => {
                return MODAL_SCROLLS.indexOf(value as ModalScroll) >= 0
            },
        },
        fullScreen: Boolean,
        trapFocus: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultTrapFocus
            },
        },
        autoFocus: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultAutoFocus
            },
        },
        customClass: String,
        customContentClass: [String, Array, Object],
        ariaRole: {
            type: String as PropType<ModalAriaRole>,
            validator: (value: unknown): value is ModalAriaRole => {
                return MODAL_ARIA_ROLES.indexOf(value as ModalAriaRole) >= 0
            },
        },
        ariaModal: Boolean,
        ariaLabel: {
            type: String,
            validator: (value: unknown) => {
                return Boolean(value)
            },
        },
        closeButtonAriaLabel: {
            type: String,
            default: () => textsOf(currentConfig(), 'modal', modalTexts).close,
        },
        destroyOnHide: {
            type: Boolean,
            default: true,
        },
        renderOnMounted: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        'after-enter': () => true,
        'after-leave': () => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        cancel: (method: ModalCancellableOption) => true,
        close: () => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (active: boolean) => true,
    },
    data() {
        return {
            isActive: this.modelValue || false,
            animating: !this.modelValue,
            destroyed: !(this.modelValue || this.renderOnMounted),
            isInContainer: false,
            // which scroll lock this instance applied, so it only ever releases its own (#4403)
            _scrollLock: null as ScrollLockMode | null,
            _isDeactivated: false, // hidden, on a page inside of <keep-alive>
        }
    },
    computed: {
        rootPartClass(): unknown {
            const classes = [
                'modal is-active',
                {
                    'is-full-screen': this.fullScreen,
                    'has-custom-container': this.isInContainer,
                },
            ]
            return this.buefyClass('modal', classes)
        },
        contentPartClass(): unknown {
            const classes = ['animation-content', { 'modal-content': !this.hasModalCard }]
            return this.buefyClass('modal.content', classes)
        },
        cancelOptions() {
            return typeof this.canCancel === 'boolean'
                ? this.canCancel
                    ? getConfig(this.$.appContext).defaultModalCanCancel
                    : []
                : this.canCancel
        },
        showX() {
            return this.cancelOptions.indexOf('x') >= 0
        },
        newWidth() {
            return typeof this.width === 'number' ? this.width + 'px' : this.width
        },
        customStyle() {
            if (!this.fullScreen) {
                return { maxWidth: this.newWidth }
            }
            return null
        },
    },
    watch: {
        modelValue(value) {
            this.isActive = value
        },
        isActive(value) {
            if (value) this.destroyed = false
            this.handleScroll()
            this.$nextTick(() => {
                // a dialog focuses one of its buttons or its field instead
                if (hasInitialFocus(this)) return
                if (value && this.$el && this.$el.focus && this.autoFocus) {
                    this.$el.focus()
                }
            })
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'modal'> {
            return {
                fullScreen: this.fullScreen,
                inContainer: this.isInContainer,
                hasCard: this.hasModalCard,
            }
        },
        handleScroll() {
            if (typeof window === 'undefined') return

            if (this.isActive) {
                this.acquireScrollLock()
            } else {
                this.releaseScrollLock()
            }
        },

        acquireScrollLock() {
            acquireScrollLock(this)
        },

        /*
         * Release the scroll lock only if this instance holds it. The lock is
         * shared, so the page stays locked while another overlay is open (#4407).
         */
        releaseScrollLock() {
            releaseScrollLock(this)
        },

        /*
         * Close the Modal if canCancel and call the cancelCallback prop (function).
         */
        cancel(method: ModalCancellableOption) {
            // ignore repeated cancels (e.g. a double click) while already closing
            if (!this.isActive) return
            if (this.cancelOptions.indexOf(method) < 0) return
            this.$emit('cancel', method)
            this.cancelCallback.apply(null, [method])
            this.close()
        },

        /*
         * Call the cancelCallback prop (function).
         * Emit events, and destroy modal if it's programmatic.
         */
        close() {
            if (this.programmatic && !startClosing(this)) return
            this.$emit('close')
            this.$emit('update:modelValue', false)
        },

        /**
         * Bound to the document, so every open overlay gets each key press. Only the one that was
         * opened last closes with Escape (#4645).
         */
        keyPress(event: KeyboardEvent) {
            const { key } = event
            if (!this.isActive || (key !== 'Escape' && key !== 'Esc')) return
            if (isEscapeTarget(this, event)) this.cancel('escape')
        },

        /*
         * Transition after-enter hook
         */
        afterEnter() {
            this.animating = false
            this.$emit('after-enter')
        },

        /*
         * Transition before-leave hook
         */
        beforeLeave() {
            this.animating = true
        },

        /*
         * Transition after-leave hook
         */
        afterLeave() {
            // The root has both v-if and v-show, so closing runs a second
            // leave for the v-if removal. Vue finishes it early when the modal
            // reopens, so ignore a leave that ends after reopening, which would
            // otherwise destroy the open modal and keep the page scroll locked
            // (#4274), and the repeated leave after the modal is destroyed.
            if (this.isActive || this.destroyed) return
            if (this.destroyOnHide) {
                this.destroyed = true
            }
            this.$emit('after-leave')
        },
    },
    created() {
        trackElement(this, { kind: 'modal' })
        trackOverlay(
            this,
            () => this.isActive,
            // Also if it can't be canceled: it covers the page, so the overlays below stay open. One
            // in a container leaves the rest of the page usable, so it doesn't hold up Escape. But if
            // the container is in an overlay, closing that would remove this modal and leave the page
            // locked.
            () =>
                !this.isInContainer ||
                this.cancelOptions.indexOf('escape') >= 0 ||
                !!findClosest(this.$el.parentElement, (parent) =>
                    isKnown(parent, 'modal', '.modal, .b-sidebar'),
                ),
        )
        closeMenusInside(this, () => this.isActive)
        returnFocusOnClose(this, () => this.isActive, {
            coversPage: () => !this.isInContainer,
            keepsFocus: () => !this.isInContainer && this.trapFocus,
        })
        listenForKeys(this)
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (this.programmatic) {
            if (isClosedBeforeMounted(this)) {
                // It was never visible, so there is no transition that would emit this. Not at once:
                // it unmounts the app, which Vue may still be mounting.
                this.$nextTick(() => {
                    if (!isUnmounting(this)) this.$emit('after-leave')
                })
                return
            }
            // not in `beforeMount`, where $el is still null
            const parent = moveToEnd(this.$el, this.container)
            // Without a match it covers the page. `defaultContainerElement` doesn't count, because
            // the modals of apps that set it for dialogs and notices would move.
            this.isInContainer = parent !== document.body
            this.isActive = true
        } else if (this.isActive) this.handleScroll()
    },
    activated() {
        // it also runs after the first mounted(), and after beforeUnmount() when a parent
        // removes the component while the page returns
        if (!this.$data._isDeactivated || isUnmounting(this)) return
        this.$data._isDeactivated = false
        this.handleScroll()
    },
    deactivated() {
        this.$data._isDeactivated = true
        this.releaseScrollLock()
    },
    beforeUnmount() {
        markUnmounting(this)
        if (typeof window !== 'undefined') {
            if (this.programmatic) {
                removeElement(this.$el)
            }
            // release the scroll lock if this modal holds it (e.g. unmounted while open)
            this.releaseScrollLock()
        }
    },
})

export type ModalProps = ExtractComponentProps<typeof Modal>

export default Modal
</script>
