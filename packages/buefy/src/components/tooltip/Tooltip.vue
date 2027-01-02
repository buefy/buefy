<template>
    <div ref="tooltip" :class="buefyClass('tooltip', rootClasses, false)">
        <transition :name="newAnimation">
            <div
                v-show="active && (isActive || always)"
                ref="content"
                :class="[buefyClass('tooltip.content', 'tooltip-content'), contentClass]">
                <template v-if="label">
                    {{ label }}
                </template>
                <template v-else-if="$slots.content">
                    <slot name="content" />
                </template>
            </div>
        </transition>
        <div
            ref="trigger"
            :class="buefyClass('tooltip.trigger', 'tooltip-trigger')"
            :style="triggerStyle"
            @click="onClick"
            @contextmenu="onContextMenu"
            @mouseenter="onHover"
            @focus.capture="onFocus"
            @blur.capture="close"
            @mouseleave="close">
            <slot ref="slot" />
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent, normalizeClass } from 'vue'
import type { PropType } from 'vue'

import { currentConfig } from '../../utils/appConfig'
import type { VueClassAttribute } from '../../utils/config'
import { buefyClass, getAdapters } from '../../utils/cssAdapter'
import { getTargetInside } from '../../utils/getTargetInside'
import { createAbsoluteElement, removeElement } from '../../utils/helpers'
import { trackOverlay } from '../../utils/openOverlays'
import { openWithFocus } from '../../utils/overlayFocus'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

export const TOOLTIP_POSITIONS = ['is-auto', 'is-top', 'is-bottom', 'is-left', 'is-right'] as const
export type TooltipPosition = (typeof TOOLTIP_POSITIONS)[number]

export const CLOSE_OPTIONS = ['inside', 'outside', 'escape'] as const
export type CloseOption = (typeof CLOSE_OPTIONS)[number]

type Side = Exclude<TooltipPosition, 'is-auto'>
const SIDES: Side[] = ['is-top', 'is-bottom', 'is-right', 'is-left']

/** More than the arrow and its margin ever need. */
const LARGE_GAP = 48

/** How many pixels of the content would be outside the window on a side of the trigger. */
function getCutOff(
    side: Side,
    { top, right, bottom, left }: DOMRect,
    { width, height }: { width: number; height: number },
    gap: number,
) {
    const isBeside = side === 'is-left' || side === 'is-right'
    let x = (left + right - width) / 2
    let y = (top + bottom - height) / 2
    if (isBeside) x = side === 'is-left' ? left - gap - width : right + gap
    else y = side === 'is-top' ? top - gap - height : bottom + gap
    const { clientWidth } = document.documentElement
    const outside = [-x, x + width - clientWidth, -y, y + height - window.innerHeight]
    return outside.reduce((sum, pixels) => sum + Math.max(0, Math.round(pixels)), 0)
}

/**
 * The room for the arrow and its margin, which apps can change with variables.
 *
 * Measures on the side where the content is. Another one, even for a moment, can make a container
 * smaller, and Firefox then scrolls it back from its end.
 *
 * With a CSS adapter, no class tells the side. The content is on the only one where it is outside
 * of the element around it.
 */
function getGap(content: HTMLElement, hasAdapter: boolean) {
    const root = content.parentElement!
    const current = SIDES.find((side) => root.classList.contains(side))
    const needsSide = !current && !hasAdapter
    if (needsSide) root.classList.add('is-top')
    // not from rectangles, which an animation can scale
    const { offsetTop, offsetLeft, offsetWidth, offsetHeight } = content
    const gaps = {
        'is-top': -offsetTop - offsetHeight,
        'is-bottom': offsetTop - root.clientHeight,
        'is-left': -offsetLeft - offsetWidth,
        'is-right': offsetLeft - root.clientWidth,
    }
    if (needsSide) root.classList.remove('is-top')
    return hasAdapter ? Math.max(0, ...Object.values(gaps)) : gaps[current ?? 'is-top']
}

/** The preferred side, or one where less of the content is cut off. */
function findSide(
    preferred: Side,
    content: HTMLElement,
    trigger: DOMRect,
    hasAdapter: boolean,
): Side {
    // in a hidden part of the page, also if the content is in the body
    if (!trigger.width && !trigger.height) return preferred
    const { display } = content.style
    // A closed tooltip has no size. The browser doesn't paint before this is undone.
    if (display) content.style.display = ''
    const size = { width: content.offsetWidth, height: content.offsetHeight }
    const choose = (gap: number) => {
        let side = preferred
        const cutOff = (option: Side) => getCutOff(option, trigger, size, gap)
        for (const option of SIDES) if (cutOff(option) < cutOff(side)) side = option
        return side
    }
    let side = preferred
    // Finding the gap writes to the page, so the browser would calculate the layout again for each
    // of many tooltips that mount together. Most are where the gap doesn't matter.
    if (size.width && [0, LARGE_GAP].some((gap) => choose(gap) !== preferred)) {
        side = choose(getGap(content, hasAdapter))
    }
    if (display) content.style.display = display
    return side
}

export default defineComponent({
    name: 'BTooltip',
    props: {
        active: {
            type: Boolean,
            default: true,
        },
        type: {
            type: String,
            default: () => currentConfig().defaultTooltipType,
        },
        label: String,
        delay: {
            type: Number,
            default: () => currentConfig().defaultTooltipDelay,
        },
        closeDelay: {
            type: Number,
            default: () => currentConfig().defaultTooltipCloseDelay,
        },
        position: {
            type: String as PropType<TooltipPosition>,
            default: 'is-auto',
            validator(value) {
                return TOOLTIP_POSITIONS.indexOf(value as TooltipPosition) > -1
            },
        },
        triggers: {
            type: Array,
            default: () => ['hover'],
        },
        always: Boolean,
        square: Boolean,
        dashed: Boolean,
        multilined: Boolean,
        size: {
            type: String,
            default: 'is-medium',
        },
        appendToBody: Boolean,
        animated: {
            type: Boolean,
            default: true,
        },
        animation: {
            type: String,
            default: 'fade',
        },
        contentClass: String,
        autoClose: {
            type: [Array<CloseOption>, Boolean],
            default: true,
        },
    },
    emits: {
        close: () => true,
        open: () => true,
    },
    data() {
        return {
            isActive: false,
            triggerStyle: {},
            timer: undefined as ReturnType<typeof setTimeout> | undefined,
            _bodyEl: undefined as HTMLElement | undefined, // Used to append to body
            resizeObserver: undefined as ResizeObserver | undefined,
            resizeListener: undefined as (() => void) | undefined,
            scrollListener: undefined as ((event: Event) => void) | undefined,
            visibilityObserver: undefined as IntersectionObserver | undefined,
            timeOutID: undefined as ReturnType<typeof setTimeout> | undefined,
            controller: undefined as AbortController | undefined,
            dynamicPosition: undefined as TooltipPosition | undefined, // Computed once opened
        }
    },
    computed: {
        rootClasses(): VueClassAttribute[] {
            return [
                'b-tooltip',
                this.type,
                this.dynamicPosition,
                this.size,
                {
                    'is-square': this.square,
                    'is-always': this.always,
                    'is-multiline': this.multilined,
                    'is-dashed': this.dashed,
                },
            ]
        },
        newAnimation() {
            return this.animated ? this.animation : undefined
        },
    },
    watch: {
        isActive() {
            this.isActive ? this.$emit('open') : this.$emit('close')
            if (this.appendToBody) {
                this.updateAppendToBody()
            }
        },
        // It shows or hides without opening, so it needs its side now
        always() {
            if (this.appendToBody) this.updateAppendToBody()
            else this.dynamicPosition = this.computePosition()
        },
        /*
         * When appendToBody property changes, create or clean up
         * the body element and its associated listeners
         */
        appendToBody(newValue, oldValue) {
            if (newValue && !oldValue) {
                this.setupAppendToBody()
            } else if (!newValue && oldValue) {
                this.teardownAppendToBody()
            }
        },
    },
    methods: {
        buefyClass,
        computePosition(): TooltipPosition {
            if (this.position !== 'is-auto') return this.position

            const trigger = this.$refs.trigger as Element
            const bounds = trigger.getBoundingClientRect()

            // prefer the opposite of the side with the least space
            const dt = bounds.top
            const db = window.innerHeight - bounds.bottom
            const dl = bounds.left
            const dr = window.innerWidth - bounds.right
            const min = Math.min(dt, db, dl, dr)
            let preferred: Side = 'is-left'
            if (min === dt) {
                preferred = 'is-bottom'
            } else if (min === db) {
                preferred = 'is-top'
            } else if (min === dl) {
                preferred = 'is-right'
            }

            // In the body, it gets its side when it opens. Until then, measuring only costs time.
            if (this.appendToBody && !this.isActive && !this.always) return preferred
            const hasAdapter = getAdapters(this).length > 0
            return findSide(preferred, this.$refs.content as HTMLElement, bounds, hasAdapter)
        },
        updateAppendToBody() {
            const tooltip = this.$refs.tooltip
            const trigger = this.$refs.trigger as Element
            if (tooltip && trigger) {
                // update wrapper tooltip
                const tooltipEl = this.$data._bodyEl!.children[0] as HTMLElement
                tooltipEl.className = ''
                // the following block no longer works in Vue 3, which was
                // introduced to address the following issue:
                // https://github.com/buefy/buefy/issues/2780
                // FIXME: I comment out the following block until we learn more
                // about the issue
                /*
                if (
                    this.$vnode &&
                    this.$vnode.data &&
                    this.$vnode.data.staticClass
                ) {
                    tooltipEl.classList.add(this.$vnode.data.staticClass)
                } */
                this.rootClasses.forEach((item) => {
                    if (typeof item === 'object') {
                        const record = item as Record<string, boolean | undefined>
                        for (const key in record) {
                            if (record[key]) {
                                tooltipEl.classList.add(key)
                            }
                        }
                    } else {
                        tooltipEl.classList.add(item!)
                    }
                })

                const classes = [...tooltipEl.classList]
                /** With an adapter, also before measuring: its classes say where the content is. */
                const setPartClass = () => {
                    const isOldSide = (name: string) =>
                        (TOOLTIP_POSITIONS as readonly string[]).includes(name)
                    tooltipEl.className = normalizeClass(
                        this.buefyClass(
                            'tooltip',
                            [classes.filter((name) => !isOldSide(name)), this.dynamicPosition],
                            true,
                        ),
                    )
                }
                setPartClass()

                // `tooltipEl` will be placed relative to `wrapper`
                // because `wrapper` should create a stacking context
                // as its z-index is non-auto
                tooltipEl.style.position = 'absolute'

                // The classes above can have the side of the last time. A closed one keeps it, because
                // it may still fade out there.
                if (this.isActive || this.always || !this.dynamicPosition) {
                    this.dynamicPosition = this.computePosition()
                }
                setPartClass()
                switch (this.dynamicPosition) {
                    case 'is-top':
                        tooltipEl.style.width = `${trigger.clientWidth}px`
                        tooltipEl.style.height = '0px'
                        tooltipEl.style.top = '0px'
                        tooltipEl.style.left = '0px'
                        break
                    case 'is-bottom':
                        tooltipEl.style.width = `${trigger.clientWidth}px`
                        tooltipEl.style.height = '0px'
                        tooltipEl.style.top = `${trigger.clientHeight}px`
                        tooltipEl.style.left = '0px'
                        break
                    case 'is-left':
                        tooltipEl.style.width = '0px'
                        tooltipEl.style.height = `${trigger.clientHeight}px`
                        tooltipEl.style.top = '0px'
                        tooltipEl.style.left = '0px'
                        break
                    case 'is-right':
                        tooltipEl.style.width = '0px'
                        tooltipEl.style.height = `${trigger.clientHeight}px`
                        tooltipEl.style.top = '0px'
                        tooltipEl.style.left = `${trigger.clientWidth}px`
                        break
                }

                const wrapper = this.$data._bodyEl!
                wrapper.style.position = 'absolute'
                this.moveToTrigger()
                wrapper.style.width = '0px'
                wrapper.style.zIndex = this.isActive || this.always ? '99' : '-1'
                this.triggerStyle = {
                    zIndex: this.isActive || this.always ? '100' : undefined,
                }
            }
        },
        /*
         * Place the body element over the trigger
         */
        moveToTrigger() {
            const rect = (this.$refs.trigger as Element).getBoundingClientRect()
            const wrapper = this.$data._bodyEl!
            wrapper.style.top = `${rect.top + window.scrollY}px`
            wrapper.style.left = `${rect.left + window.scrollX}px`
        },
        /*
         * Create the body element and set up the listeners needed
         * to keep it positioned relative to the trigger
         */
        setupAppendToBody() {
            if (typeof window === 'undefined' || this.$data._bodyEl) return

            this.controller = new window.AbortController()
            this.$data._bodyEl = createAbsoluteElement(this.$refs.content as Element)
            this.updateAppendToBody()
            // updates the tooltip position if the tooltip is inside
            // `.animation-content`
            const animation = this.$el.closest('.animation-content')
            if (animation != null) {
                const listener = () => {
                    this.updateAppendToBody()
                    animation.removeEventListener('transitionend', listener)
                }
                animation.addEventListener('transitionend', listener, {
                    signal: this.controller.signal,
                })
            }
            // observes changes in the window size
            this.resizeListener = () => this.updateAppendToBody()
            window.addEventListener('resize', this.resizeListener)
            // observes changes in the size of the immediate parent
            if (window.ResizeObserver) {
                this.resizeObserver = new ResizeObserver(this.resizeListener)
                const parentNode = this.$el.parentNode
                if (parentNode != null && parentNode.nodeType === Node.ELEMENT_NODE) {
                    this.resizeObserver.observe(parentNode)
                }
            }
            // The body element does not move with a scrolling container around the
            // trigger, such as a sticky-header table, so follow it (#3972). Scroll
            // events don't bubble, so they have to be captured.
            this.scrollListener = ({ target }) => {
                if (!this.isActive && !this.always) return
                // scrolling the page moves the body element too
                if (target === document || !(target as Node).contains(this.$el)) return
                this.moveToTrigger()
            }
            window.addEventListener('scroll', this.scrollListener, true)
            // Hide the tooltip while its trigger is scrolled out of such a container.
            // Otherwise it floats outside, and can make the page taller. The margin
            // leaves out triggers that are only outside the viewport.
            if (window.IntersectionObserver) {
                this.visibilityObserver = new IntersectionObserver(
                    (entries) => {
                        const { isIntersecting } = entries[entries.length - 1]
                        this.$data._bodyEl!.style.display = isIntersecting ? '' : 'none'
                        if (isIntersecting) this.moveToTrigger()
                    },
                    { rootMargin: '1000000px' },
                )
                this.visibilityObserver.observe(this.$refs.trigger as Element)
            }
        },
        /*
         * Remove the body element and tear down its associated listeners
         */
        teardownAppendToBody() {
            if (this.resizeListener != null) {
                window.removeEventListener('resize', this.resizeListener)
                this.resizeListener = undefined
            }
            if (this.resizeObserver != null) {
                this.resizeObserver.disconnect()
                this.resizeObserver = undefined
            }
            if (this.scrollListener != null) {
                window.removeEventListener('scroll', this.scrollListener, true)
                this.scrollListener = undefined
            }
            if (this.visibilityObserver != null) {
                this.visibilityObserver.disconnect()
                this.visibilityObserver = undefined
            }
            if (this.controller != null) {
                this.controller.abort()
                this.controller = undefined
            }
            if (this.$data._bodyEl) {
                removeElement(this.$data._bodyEl)
                this.$data._bodyEl = undefined
            }
        },
        onClick() {
            if (this.triggers.indexOf('click') < 0) return
            // if not active, toggle after clickOutside event
            // this fixes toggling programmatic
            this.$nextTick(() => {
                // unmounted meanwhile: beforeUnmount already cleared the timers (#4404)
                if (isUnmounting(this)) return
                clearTimeout(this.timeOutID)
                this.timeOutID = setTimeout(() => this.open())
            })
        },
        onHover() {
            if (this.triggers.indexOf('hover') < 0) {
                this.cancelClose()
                return
            }
            this.open()
        },
        onContextMenu(e: { preventDefault: Event['preventDefault'] }) {
            if (this.triggers.indexOf('contextmenu') < 0) return
            e.preventDefault()
            this.open()
        },
        onFocus() {
            if (this.triggers.indexOf('focus') < 0) {
                this.cancelClose()
                return
            }
            openWithFocus(() => this.open())
        },
        /*
         * Keep an open tooltip open during its close delay
         */
        cancelClose() {
            if (this.isActive) clearTimeout(this.timer)
        },
        open() {
            this.dynamicPosition = this.computePosition()
            // a repeated open (e.g. hover, then focus) replaces the pending one (#4404),
            // and opening again cancels a delayed close
            clearTimeout(this.timer)
            if (this.delay) {
                this.timer = setTimeout(() => {
                    this.isActive = true
                    this.timer = undefined
                }, this.delay)
            } else {
                this.isActive = true
            }
        },
        close() {
            // `false` keeps it open, and an array lists other ways to close it
            if (this.autoClose !== true) {
                // but don't open it later, after the pointer or the focus left
                if (!this.isActive) clearTimeout(this.timer)
                return
            }
            clearTimeout(this.timer)
            if (this.closeDelay) {
                this.timer = setTimeout(() => {
                    this.isActive = false
                    this.timer = undefined
                }, this.closeDelay)
            } else {
                this.isActive = false
            }
        },
        /*
         * Close tooltip if clicked outside.
         */
        clickedOutside(event: MouseEvent) {
            if (this.isActive) {
                if (Array.isArray(this.autoClose)) {
                    const content = this.$refs.content as Element
                    // isInWhiteList() decides, because apps can override it
                    const isInside = this.isInWhiteList(
                        getTargetInside(event, [content]) ?? event.target,
                    )
                    if (this.autoClose.includes('outside')) {
                        if (!isInside) {
                            this.isActive = false
                            return
                        }
                    }
                    if (this.autoClose.includes('inside')) {
                        if (isInside) this.isActive = false
                    }
                }
            }
        },
        /*
         * Keypress event that is bound to the document
         */
        keyPress({ key }: { key: KeyboardEvent['key'] }) {
            if (this.isActive && (key === 'Escape' || key === 'Esc')) {
                if (Array.isArray(this.autoClose)) {
                    if (this.autoClose.indexOf('escape') >= 0) this.isActive = false
                }
            }
        },
        /*
         * White-listed items to not close when clicked.
         */
        isInWhiteList(el: EventTarget | null) {
            if (el === this.$refs.content) return true
            // All chidren from content
            if (this.$refs.content != null) {
                const children = (this.$refs.content as Element).querySelectorAll('*')
                for (const child of children) {
                    if (el === child) {
                        return true
                    }
                }
            }
            return false
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (this.appendToBody) {
            this.setupAppendToBody()
        }
        // dynamicPosition has to be computed if it is always shown
        if (this.always) {
            this.dynamicPosition = this.computePosition()
        }
    },
    created() {
        // It leaves Escape to what is below, and is only here to close with an overlay around it
        trackOverlay(
            this,
            () => this.isActive,
            () => false,
            {
                isPartOfPage: () => true,
                close: () => {
                    // The app keeps it open, and in its place it is hidden with the overlay
                    const staysOpen = Array.isArray(this.autoClose)
                        ? this.autoClose.length === 0
                        : !this.autoClose
                    if (staysOpen && !this.appendToBody) return
                    clearTimeout(this.timer)
                    this.isActive = false
                },
            },
        )
        if (typeof window !== 'undefined') {
            document.addEventListener('click', this.clickedOutside)
            document.addEventListener('keyup', this.keyPress)
        }
    },
    beforeUnmount() {
        markUnmounting(this)
        if (typeof window !== 'undefined') {
            document.removeEventListener('click', this.clickedOutside)
            document.removeEventListener('keyup', this.keyPress)
        }
        this.teardownAppendToBody()
        clearTimeout(this.timer)
        clearTimeout(this.timeOutID)
    },
})
</script>
