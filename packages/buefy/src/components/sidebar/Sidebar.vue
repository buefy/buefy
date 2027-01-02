<template>
    <div :class="buefyClass('sidebar', 'b-sidebar')">
        <div
            :class="buefyClass('sidebar.background', 'sidebar-background')"
            v-if="overlay && isOpen" />
        <transition :name="transitionName" @before-enter="beforeEnter" @after-enter="afterEnter">
            <div
                v-show="isOpen"
                ref="sidebarContent"
                :class="buefyClass('sidebar.content', ['sidebar-content navbar', rootClasses])"
                @mouseenter="onHover"
                @mouseleave="onHoverLeave">
                <button
                    type="button"
                    v-if="fullwidth"
                    @click="clickedCloseButton"
                    :class="buefyClass('sidebar.close', 'modal-close is-large sidebar-close')"
                    :aria-label="buefyTexts.close" />
                <slot />
            </div>
        </transition>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { currentConfig, getConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import { textsOf, sidebarTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import type { ModalScrollOption, VueClassAttribute } from '../../utils/config'
import { removeElement } from '../../utils/helpers'
import {
    closeMenusInside,
    isClickAbove,
    isEscapeTarget,
    trackClicks,
    trackOverlay,
} from '../../utils/openOverlays'
import { getTargetInside } from '../../utils/getTargetInside'
import { returnFocusOnClose } from '../../utils/overlayFocus'
import { listenForKeys, moveOffPage, moveToEnd } from '../../utils/overlayBase'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import { acquireScrollLock, releaseScrollLock } from '../../utils/scrollLock'
import type { ScrollLockMode } from '../../utils/scrollLock'

export const SIDEBAR_POSITIONS = ['fixed', 'absolute', 'static'] as const
export type SidebarPosition = (typeof SIDEBAR_POSITIONS)[number]

export const SCROLL_BEHAVIORS = ['clip', 'keep'] as const
export type ScrollBehavior = ModalScrollOption

export const CANCEL_METHODS = ['escape', 'outside']
export type CancelMethod = (typeof CANCEL_METHODS)[number]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CancelHandler = (method: CancelMethod, ...args: any[]) => void

export default defineComponent({
    name: 'BSidebar',
    provide() {
        // the label of a field around it isn't for the controls inside
        return { BLabelScope: this as unknown }
    },
    props: {
        modelValue: Boolean,
        type: [String, Object] as PropType<VueClassAttribute>,
        overlay: Boolean,
        position: {
            type: String as PropType<SidebarPosition>,
            default: 'fixed',
            validator: (value: SidebarPosition) => {
                return SIDEBAR_POSITIONS.indexOf(value) >= 0
            },
        },
        fullheight: Boolean,
        fullwidth: Boolean,
        right: Boolean,
        mobile: {
            type: String,
        },
        reduce: Boolean,
        expandOnHover: Boolean,
        expandOnHoverFixed: Boolean,
        delay: {
            type: [Number, null] as PropType<number | null>,
            default: () => currentConfig().defaultSidebarDelay,
        },
        canCancel: {
            type: [Array<CancelMethod>, Boolean],
            default: () => ['escape', 'outside'] as CancelMethod[],
        },
        onCancel: {
            type: Function as PropType<CancelHandler>,
            default: () => {},
        },
        scroll: {
            type: String as PropType<ScrollBehavior>,
            default: () => {
                return currentConfig().defaultModalScroll || 'clip'
            },
            validator: (value: ScrollBehavior) => {
                return SCROLL_BEHAVIORS.indexOf(value) >= 0
            },
        },
    },
    emits: {
        close: () => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (_value: boolean) => true,
    },
    data() {
        return {
            isOpen: this.modelValue,
            isDelayOver: false,
            transitionName: undefined as string | undefined,
            animating: true,
            // which scroll lock this instance applied, so it only ever releases its own (#4403)
            _scrollLock: null as ScrollLockMode | null,
            _isDeactivated: false, // hidden, on a page inside of <keep-alive>
            hasLeaved: false,
            timer: undefined as ReturnType<typeof setTimeout> | undefined,
        }
    },
    computed: {
        buefyTexts(): BuefyTexts['sidebar'] {
            return textsOf(getConfig(this.$.appContext), 'sidebar', sidebarTexts)
        },
        rootClasses() {
            return [
                this.type,
                {
                    'is-fixed': this.isFixed,
                    'is-static': this.isStatic,
                    'is-absolute': this.isAbsolute,
                    'is-fullheight': this.fullheight,
                    'is-fullwidth': this.fullwidth,
                    'is-right': this.right,
                    'is-mini': this.reduce && !this.isDelayOver,
                    'is-mini-expand': this.expandOnHover || this.isDelayOver,
                    'is-mini-expand-fixed':
                        (this.expandOnHover && this.expandOnHoverFixed) || this.isDelayOver,
                    'is-mini-delayed': this.delay !== null,
                    'is-mini-mobile': this.mobile === 'reduce',
                    'is-hidden-mobile': this.mobile === 'hide',
                    'is-fullwidth-mobile': this.mobile === 'fullwidth',
                },
            ]
        },
        cancelOptions() {
            return typeof this.canCancel === 'boolean'
                ? this.canCancel
                    ? ['escape', 'outside']
                    : []
                : (this.canCancel ?? []) // apps can pass null, which Vue accepts for every prop
        },
        isStatic() {
            return this.position === 'static'
        },
        isFixed() {
            return this.position === 'fixed'
        },
        isAbsolute() {
            return this.position === 'absolute'
        },
    },
    watch: {
        modelValue: {
            handler(value) {
                this.isOpen = value
                if (this.overlay) {
                    this.handleScroll()
                }
                const open = this.right ? !value : value
                this.transitionName = !open ? 'slide-prev' : 'slide-next'
            },
            immediate: true,
        },
    },
    methods: {
        buefyClass,
        /**
         * Bound to the document, so every open overlay gets each key press. Only the one that was
         * opened last closes with Escape (#4645).
         */
        keyPress(event: { key?: KeyboardEvent['key'] }) {
            const { key } = event
            if (!this.isFixed || !this.isOpen || (key !== 'Escape' && key !== 'Esc')) return
            if (isEscapeTarget(this, event)) this.cancel('escape')
        },

        /*
         * Close the Sidebar if canCancel and call the onCancel prop (function).
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cancel(method: CancelMethod, ...args: any[]) {
            if (this.cancelOptions.indexOf(method) < 0) return
            if (this.isStatic) return

            this.onCancel.call(null, method, ...args)
            this.close()
        },

        /*
         * Call the onCancel prop (function) and emit events
         */
        close() {
            this.isOpen = false
            this.$emit('close')
            this.$emit('update:modelValue', false)
        },

        /**
         * Closes a fixed sidebar with a click on the page. A click in an overlay that opened later,
         * such as a modal, leaves it open (#4681).
         */
        clickedOutside(event: MouseEvent) {
            if (!this.isFixed || !this.isOpen || this.animating) {
                return
            }

            if (
                !getTargetInside(event, [this.$refs.sidebarContent as HTMLElement]) &&
                !isClickAbove(this, event)
            ) {
                this.cancel('outside')
            }
        },

        /*
         * Transition before-enter hook
         */
        beforeEnter() {
            this.animating = true
        },

        /*
         * Transition after-leave hook
         */
        afterEnter() {
            this.animating = false
        },

        handleScroll() {
            if (typeof window === 'undefined') return

            if (this.modelValue) {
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
        onHover() {
            if (this.delay) {
                this.hasLeaved = false
                // restart the delay rather than stacking timers (#4404)
                clearTimeout(this.timer)
                this.timer = setTimeout(() => {
                    if (!this.hasLeaved) {
                        this.isDelayOver = true
                    }
                    this.timer = undefined
                }, this.delay)
            } else {
                this.isDelayOver = false
            }
        },
        onHoverLeave() {
            this.hasLeaved = true
            clearTimeout(this.timer)
            this.timer = undefined
            this.isDelayOver = false
        },
        /*
         * Close sidebar if close button is clicked.
         */
        clickedCloseButton() {
            if (this.isFixed) {
                if (this.isOpen && this.fullwidth) {
                    this.cancel('outside')
                }
            }
        },
    },
    created() {
        trackOverlay(
            this,
            () => this.isOpen,
            // One that Escape can't close must not keep a modal from closing, also with an overlay:
            // modals are drawn above sidebars
            () => this.isFixed && this.cancelOptions.indexOf('escape') >= 0,
            { isPartOfPage: () => !this.isFixed },
        )
        trackClicks(this)
        closeMenusInside(this, () => this.isOpen)
        returnFocusOnClose(this, () => this.isOpen, { coversPage: () => this.overlay })
        listenForKeys(this)
        if (typeof window !== 'undefined') {
            document.addEventListener('click', this.clickedOutside)
        }
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (typeof window !== 'undefined') {
            if (this.isFixed) {
                moveToEnd(this.$el)
            }
        }
        if (this.overlay && this.modelValue) {
            this.handleScroll()
        }
        if (this.isOpen) {
            // open from the start, so there is no transition. Wait for the current click,
            // which would close the sidebar if it also rendered it
            setTimeout(() => {
                this.animating = false
            })
        }
    },
    activated() {
        // it also runs after the first mounted(), and after beforeUnmount() when a parent
        // removes the component while the page returns
        if (!this.$data._isDeactivated || isUnmounting(this)) return
        this.$data._isDeactivated = false
        if (this.isFixed) {
            moveToEnd(this.$el)
        }
        // later, so that the click that opened the page doesn't close the sidebar
        setTimeout(() => {
            if (this.$data._isDeactivated || isUnmounting(this)) return
            document.addEventListener('click', this.clickedOutside)
        })
        if (this.overlay) {
            this.handleScroll()
        }
    },
    deactivated() {
        this.$data._isDeactivated = true
        document.removeEventListener('click', this.clickedOutside)
        this.releaseScrollLock()
        if (this.isFixed) {
            moveOffPage(this.$el)
        }
    },
    beforeUnmount() {
        markUnmounting(this)
        if (typeof window !== 'undefined') {
            document.removeEventListener('click', this.clickedOutside)
            // release the scroll lock if this sidebar holds it (e.g. unmounted while open)
            this.releaseScrollLock()
        }
        if (this.isFixed) {
            removeElement(this.$el)
        }
        clearTimeout(this.timer)
    },
})
</script>
