<template>
    <div
        :class="buefyClass('carousel', ['carousel', { 'is-overlay': overlay }])"
        @pointerenter="isMouseInside = $event.pointerType !== 'touch'"
        @pointerleave="isMouseInside = false"
        @mouseenter="checkPause"
        @mouseleave="startTimer"
        @focusin="onFocusin"
        @focusout="onFocusout">
        <progress
            v-if="progress"
            :class="buefyClass('carousel.progress', ['progress', progressType])"
            :value="activeChild"
            :max="childItems.length - 1">
            {{ childItems.length - 1 }}
        </progress>
        <div
            :class="buefyClass('carousel.items', 'carousel-items')"
            @mousedown="dragStart"
            @mouseup="dragEnd"
            @touchstart.stop="dragStart"
            @touchend.stop="dragEnd">
            <slot />
            <div
                v-if="arrow"
                ref="arrows"
                :class="
                    buefyClass('carousel.arrows', ['carousel-arrow', { 'is-hovered': arrowHover }])
                ">
                <b-icon
                    v-show="hasPrev"
                    v-bind="getArrowPartAttrs('previous', 'has-icons-left')"
                    role="button"
                    tabindex="0"
                    :aria-label="ariaPreviousLabel"
                    @click="prev"
                    @keydown.enter.space.prevent="!$event.repeat && prev()"
                    :pack="iconPack"
                    :icon="iconPrev"
                    :size="iconSize"
                    both />
                <b-icon
                    v-show="hasNext"
                    v-bind="getArrowPartAttrs('next', 'has-icons-right')"
                    role="button"
                    tabindex="0"
                    :aria-label="ariaNextLabel"
                    @click="next"
                    @keydown.enter.space.prevent="!$event.repeat && next()"
                    :pack="iconPack"
                    :icon="iconNext"
                    :size="iconSize"
                    both />
            </div>
        </div>
        <div
            v-if="autoplay && pauseHover && pauseInfo && isPause"
            :class="buefyClass('carousel.pause', 'carousel-pause')">
            <span :class="buefyClass('carousel.pause-label', ['tag', pauseInfoType])">
                {{ pauseText }}
            </span>
        </div>
        <template v-if="withCarouselList && !indicator">
            <slot :active="activeChild" :switch="changeActive" name="list" />
        </template>
        <div
            v-if="indicator"
            :class="buefyClass('carousel.indicators', ['carousel-indicator', indicatorClasses])">
            <a
                v-for="(item, index) in sortedItems"
                :class="
                    buefyClass(
                        'carousel.indicator',
                        ['indicator-item', { 'is-active': item.isActive }],
                        item.isActive,
                    )
                "
                @mouseover="modeChange('hover', index)"
                role="button"
                tabindex="0"
                :aria-label="$slots.indicators ? undefined : String(index + 1)"
                :aria-current="item.isActive || undefined"
                @click="modeChange('click', index)"
                @keydown.enter.space.prevent="changeActive(index)"
                :key="item.uniqueValue">
                <slot :i="index" name="indicators">
                    <span
                        :class="
                            buefyClass(
                                'carousel.indicator-mark',
                                ['indicator-style', indicatorStyle],
                                item.isActive,
                            )
                        " />
                </slot>
            </a>
        </div>
        <template v-if="overlay">
            <slot name="overlay" />
        </template>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { currentConfig, getConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import { carouselTexts, textsOf } from '../../utils/texts'

import BIcon from '../icon/Icon.vue'
import ProviderParentMixin, { Sorted } from '../../utils/ProviderParentMixin'
import { mod, bound } from '../../utils/helpers'
import { isMirrored } from '../../utils/direction'

import { keepArrowFocus } from './arrowFocus'
import type { ICarouselItem } from './types'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

export const INDICATOR_MODES = ['hover', 'click'] as const
export type IndicatorMode = (typeof INDICATOR_MODES)[number]

export default defineComponent({
    name: 'BCarousel',
    components: {
        BIcon,
    },
    mixins: [ProviderParentMixin<typeof Sorted, ICarouselItem>('carousel', Sorted)],
    props: {
        modelValue: {
            type: Number,
            default: 0,
        },
        animated: {
            type: String,
            default: 'slide',
        },
        interval: Number,
        hasDrag: {
            type: Boolean,
            default: true,
        },
        autoplay: {
            type: Boolean,
            default: true,
        },
        pauseHover: {
            type: Boolean,
            default: true,
        },
        pauseInfo: {
            type: Boolean,
            default: true,
        },
        pauseInfoType: {
            type: String,
            default: 'is-white',
        },
        pauseText: {
            type: String,
            default: () => textsOf(currentConfig(), 'carousel', carouselTexts).pause,
        },
        arrow: {
            type: Boolean,
            default: true,
        },
        arrowHover: {
            type: Boolean,
            default: true,
        },
        repeat: {
            type: Boolean,
            default: true,
        },
        iconPack: String,
        iconSize: String,
        iconPrev: {
            type: String,
            default: () => {
                return currentConfig().defaultIconPrev
            },
        },
        iconNext: {
            type: String,
            default: () => {
                return currentConfig().defaultIconNext
            },
        },
        indicator: {
            type: Boolean,
            default: true,
        },
        indicatorBackground: Boolean,
        indicatorCustom: Boolean,
        indicatorCustomSize: {
            type: String,
            default: 'is-small',
        },
        indicatorInside: {
            type: Boolean,
            default: true,
        },
        indicatorMode: {
            type: String as PropType<IndicatorMode>,
            default: 'click',
        },
        indicatorPosition: {
            type: String,
            default: 'is-bottom',
        },
        indicatorStyle: {
            type: String,
            default: 'is-dots',
        },
        overlay: Boolean,
        progress: Boolean,
        progressType: {
            type: String,
            default: 'is-primary',
        },
        withCarouselList: Boolean,
        ariaNextLabel: {
            type: String,
            default: () => textsOf(currentConfig(), 'carousel', carouselTexts).next,
        },
        ariaPreviousLabel: {
            type: String,
            default: () => textsOf(currentConfig(), 'carousel', carouselTexts).previous,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        change: (_index: number) => true,
        click: () => true,
        'update:modelValue': (_value: number) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            transition: 'next',
            activeChild: this.modelValue || 0,
            isPause: false,
            // not for a finger: after a tap, browsers don't tell when it has left
            isMouseInside: false,
            dragX: false as number | false,
            timer: undefined as ReturnType<typeof setInterval> | undefined,
        }
    },
    computed: {
        indicatorClasses() {
            return [
                {
                    'has-background': this.indicatorBackground,
                    'has-custom': this.indicatorCustom,
                    'is-inside': this.indicatorInside,
                },
                this.indicatorCustom && this.indicatorCustomSize,
                this.indicatorInside && this.indicatorPosition,
            ]
        },

        // checking arrows
        hasPrev() {
            return this.repeat || this.activeChild !== 0
        },
        hasNext() {
            return this.repeat || this.activeChild < this.childItems.length - 1
        },

        activeChildIndex() {
            const item = this.sortedItems[this.activeChild]
            return item != null ? item.index : undefined
        },
    },
    watch: {
        hasPrev() {
            keepArrowFocus(this.$refs.arrows as HTMLElement | undefined)
        },
        hasNext() {
            keepArrowFocus(this.$refs.arrows as HTMLElement | undefined)
        },
        /*
         * When v-model is changed set the new active item.
         */
        modelValue(value) {
            if (this.childItems.length === 0) {
                // the items may come later
                this.activeChild = value
                return
            }
            this.changeActive(value)
        },
        /*
         * When carousel-items are updated, set active one.
         */
        sortedItems(items) {
            if (this.activeChild >= items.length && this.activeChild > 0) {
                this.changeActive(this.activeChild - 1)
            }
        },
        /*
         *  When autoplay is changed, start or pause timer accordingly
         */
        autoplay(status) {
            status ? this.startTimer() : this.pauseTimer()
        },
        /*
         *  Since the timer can get paused at the end, if repeat is changed we need to restart it
         */
        repeat(status) {
            if (status) {
                this.startTimer()
            }
        },
    },

    methods: {
        buefyClass,
        getArrowPartAttrs(direction: 'previous' | 'next', classes: string) {
            return getRootPartAttrs(this, 'carousel.arrow', classes, direction)
        },
        startTimer() {
            if (!this.autoplay || this.timer) return
            // an arrow that is pressed with the mouse or the keyboard also gets here
            if (this.pauseHover && (this.isMouseInside || this.hasKeyboardFocus())) {
                this.isPause = true
                return
            }
            this.isPause = false
            this.timer = setInterval(
                () => {
                    const { length } = this.childItems
                    // keep waiting for items that arrive later
                    if (!this.repeat && length > 0 && this.activeChild >= length - 1) {
                        this.pauseTimer()
                    } else {
                        this.next()
                    }
                },
                this.interval || getConfig(this.$.appContext).defaultCarouselInterval,
            )
        },
        pauseTimer() {
            this.isPause = true
            if (this.timer) {
                clearInterval(this.timer)
                this.timer = undefined
            }
        },
        restartTimer() {
            this.pauseTimer()
            this.startTimer()
        },
        checkPause() {
            if (this.pauseHover && this.autoplay) {
                this.pauseTimer()
            }
        },
        /**
         * A click focuses an arrow too, but must not stop the slides after the mouse has left.
         */
        hasKeyboardFocus(): boolean {
            // in a custom element, the document only knows that the focus is somewhere in there
            const { activeElement } = this.$el.getRootNode() as Document | ShadowRoot
            return !!activeElement?.matches(':focus-visible') && this.$el.contains(activeElement)
        },
        onFocusin() {
            if (this.hasKeyboardFocus()) this.checkPause()
        },
        onFocusout(event: FocusEvent) {
            // removing the focused element while unmounting fires this too
            if (isUnmounting(this)) return
            if (this.$el.contains(event.relatedTarget as Node | null)) return
            this.startTimer()
        },
        /*
         * Change the active item and emit change event.
         * action only for animated slide, there true = next, false = prev
         */
        changeActive(newIndex: number, direction: number = 0) {
            if (this.activeChild === newIndex || isNaN(newIndex)) return
            // no index is valid without items
            if (this.childItems.length === 0) return

            direction = direction || newIndex - this.activeChild

            newIndex = this.repeat
                ? mod(newIndex, this.childItems.length)
                : bound(newIndex, 0, this.childItems.length - 1)

            this.transition = direction > 0 ? 'prev' : 'next'
            // Transition names are reversed from the actual direction for correct effect

            this.activeChild = newIndex
            if (newIndex !== this.modelValue) {
                this.$emit('update:modelValue', newIndex)
            }
            this.restartTimer()
            this.$emit('change', newIndex) // BC
        },
        // Indicator trigger when change active item.
        modeChange(trigger: IndicatorMode, value: number) {
            if (this.indicatorMode === trigger) {
                return this.changeActive(value)
            }
        },
        prev() {
            this.changeActive(this.activeChild - 1, -1)
        },
        next() {
            this.changeActive(this.activeChild + 1, 1)
        },
        // handle drag event
        dragStart(event: MouseEvent | TouchEvent) {
            if (!this.hasDrag || !(event.target as HTMLElement).draggable) return
            const touches = (event as TouchEvent).touches
            this.dragX = touches
                ? (event as TouchEvent).changedTouches[0].pageX
                : (event as MouseEvent).pageX
            if (touches) {
                this.pauseTimer()
            } else {
                event.preventDefault()
            }
        },
        dragEnd(event: MouseEvent | TouchEvent) {
            if (this.dragX === false) return
            const touches = (event as TouchEvent).touches
            const detected = touches
                ? (event as TouchEvent).changedTouches[0].pageX
                : (event as MouseEvent).pageX
            const diffX = detected - this.dragX
            if (Math.abs(diffX) > 30) {
                // the next item is on the left in right-to-left pages
                if (diffX < 0 !== isMirrored(this.$el)) {
                    this.next()
                } else {
                    this.prev()
                }
            } else if (touches) {
                // Suppress the browser's compatibility click, then send
                // exactly one click, which bubbles to the item (#4671)
                event.preventDefault()
                ;(event.target as HTMLElement).click()
                this.$emit('click')
            } else {
                // The browser sends its own click after mouseup, which
                // bubbles to the item with the native event; only the
                // carousel's own click needs emitting here (#4671)
                this.$emit('click')
            }
            if (touches) {
                this.startTimer()
            }
            this.dragX = false
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        this.startTimer()
    },
    beforeUnmount() {
        markUnmounting(this)
        this.pauseTimer()
    },
})
</script>
