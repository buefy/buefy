<template>
    <div
        :class="
            buefyClass('carousel-list', [
                'carousel carousel-list',
                { 'has-shadow': scrollIndex > 0, 'has-drag': settings.hasDrag },
            ])
        "
        @mousedown.prevent="dragStart"
        @touchstart="dragStart"
        @click.capture="cancelClickAfterDrag"
        @scroll.self="undoScroll">
        <div
            :class="buefyClass('carousel-list.slides', ['carousel-slides', listClass])"
            :style="slidesStyle">
            <div
                v-for="(list, index) in data"
                :class="getSlidePartClass(index)"
                @mouseup="checkAsIndicator(index, $event)"
                @touchend="checkAsIndicator(index, $event)"
                v-bind="asIndicator ? getButtonAttrs(list, index) : {}"
                @focusin="showSlide(index)"
                @click="onSlideClick(index, $event)"
                @keydown.enter.space.self="onSlideKeydown(index, $event)"
                :key="index"
                :style="itemStyle">
                <slot
                    v-if="$slots.item"
                    :index="index"
                    :active="activeItem"
                    :scroll="scrollIndex"
                    v-bind="list"
                    :list="list"
                    name="item">
                    <b-image :src="list.image" v-bind="getImageAttrs(list)" />
                </slot>
                <b-image v-else :src="list.image" v-bind="getImageAttrs(list)" />
            </div>
        </div>
        <div
            v-if="arrow"
            ref="arrows"
            :class="
                buefyClass('carousel-list.arrows', [
                    'carousel-arrow',
                    { 'is-hovered': settings.arrowHover },
                ])
            ">
            <b-icon
                v-show="hasPrev"
                v-bind="getArrowPartAttrs('previous', 'has-icons-left')"
                role="button"
                tabindex="0"
                :aria-label="ariaPreviousLabel"
                @click.prevent="prev"
                @keydown.enter.space.prevent="!$event.repeat && prev()"
                :pack="settings.iconPack"
                :icon="settings.iconPrev"
                :size="settings.iconSize"
                both />
            <b-icon
                v-show="hasNext"
                v-bind="getArrowPartAttrs('next', 'has-icons-right')"
                role="button"
                tabindex="0"
                :aria-label="ariaNextLabel"
                @click.prevent="next"
                @keydown.enter.space.prevent="!$event.repeat && next()"
                :pack="settings.iconPack"
                :icon="settings.iconNext"
                :size="settings.iconSize"
                both />
        </div>
    </div>
</template>

<script lang="ts">
import { camelize, defineComponent } from 'vue'
import type { PropType } from 'vue'

import { sign, mod, bound } from '../../utils/helpers'
import { isMirrored } from '../../utils/direction'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import { carouselTexts, textsOf } from '../../utils/texts'

import { keepArrowFocus } from './arrowFocus'

import BIcon from '../icon/Icon.vue'
import BImage from '../image/Image.vue'

// Item type of the `data` prop.
// Ideally, this should be a type parameter, but I was not able to figure out
// how to realize it with the Options API.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Datum = any

export interface BreakpointSettings {
    arrowHover: boolean
    hasGrayscale?: boolean
    hasOpacity?: boolean
    repeat?: boolean
    hasDrag: boolean
    itemsToShow: number
    itemsToList: number
    iconPack?: string
    iconSize?: string
    iconPrev: string
    iconNext: string
}

// how far (in px) a press may move and still count as a click
const CLICK_TOLERANCE = 10

export type BreakpointOptions = Partial<BreakpointSettings>

const IMAGE_PROPS = new Set(Object.keys(BImage.props))
// What an item can set on the element of `BImage`, besides `data-*` and `aria-*`. `image` does
// nothing there, and only stays so that snapshots of apps don't change.
const IMAGE_ATTRS = [
    'image',
    'class',
    'style',
    'id',
    'title',
    'role',
    'tabindex',
    'lang',
    'dir',
    'hidden',
    'draggable',
    'translate',
    'itemprop',
    'itemscope',
    'itemtype',
]

export default defineComponent({
    name: 'BCarouselList',
    components: {
        BIcon,
        BImage,
    },
    props: {
        data: {
            type: Array<Datum>,
            default: () => [],
        },
        modelValue: {
            type: Number,
            default: 0,
        },
        scrollValue: {
            type: Number,
            default: 0,
        },
        hasDrag: {
            type: Boolean,
            default: true,
        },
        hasGrayscale: Boolean,
        hasOpacity: Boolean,
        repeat: Boolean,
        itemsToShow: {
            type: Number,
            default: 4,
        },
        itemsToList: {
            type: Number,
            default: 1,
        },
        asIndicator: Boolean,
        arrow: {
            type: Boolean,
            default: true,
        },
        arrowHover: {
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
        breakpoints: {
            type: Object as PropType<Record<number, BreakpointOptions>>,
            default: () => ({}),
        },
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
        switch: (_value: number) => true,
        'update:modelValue': (_value: number) => true,
        'updated:scroll': (_index: number) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            activeItem: this.modelValue,
            scrollIndex: this.asIndicator ? this.scrollValue : this.modelValue,
            delta: 0,
            dragX: false as number | false,
            isDragReversed: false,
            hold: 0,
            // where and when the last press started, for as-indicator clicks
            pressX: null as number | null,
            pressTime: 0,
            // while the events of a release are still running
            isPressEnding: false,
            // whether the last press moved far enough to be a drag
            hasDragged: false,
            windowWidth: 0,
            touch: false,
            observer: null as ResizeObserver | null,
            refresh_: 0,
        }
    },
    computed: {
        dragging() {
            return this.dragX !== false
        },
        listClass() {
            return [
                {
                    'has-grayscale': this.settings.hasGrayscale,
                    'has-opacity': this.settings.hasOpacity,
                    'is-dragging': this.dragging,
                },
            ]
        },
        itemStyle() {
            return `width: ${this.itemWidth}px;`
        },
        translation() {
            return -bound(
                this.delta + this.scrollIndex * this.itemWidth,
                0,
                (this.data.length - this.settings.itemsToShow) * this.itemWidth,
            )
        },
        slidesStyle() {
            // the styles use the variable in right-to-left pages
            return (
                `transform:translateX(${this.translation}px);` +
                `--b-carousel-list-shift:${-this.translation}px`
            )
        },
        total() {
            return this.data.length - this.settings.itemsToShow
        },
        hasPrev() {
            return this.settings.repeat || this.scrollIndex > 0
        },
        hasNext() {
            return this.settings.repeat || this.scrollIndex < this.total
        },
        breakpointKeys() {
            return Object.keys(this.breakpoints).sort((a, b) => +b - +a)
        },
        settings(): BreakpointSettings {
            const breakpoint = this.breakpointKeys.filter((breakpoint) => {
                if (this.windowWidth >= +breakpoint) {
                    return true
                } else {
                    return false
                }
            })[0]
            if (breakpoint) {
                return { ...this.$props, ...this.breakpoints[+breakpoint] }
            }
            return this.$props
        },
        itemWidth() {
            if (this.windowWidth) {
                // Ensure component is mounted
                /* eslint-disable-next-line */
                this.refresh_ // We force the computed property to refresh if this prop is changed

                const rect = this.$el.getBoundingClientRect()
                return rect.width / this.settings.itemsToShow
            }
            return 0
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
            this.switchTo(this.asIndicator ? this.getIndicatorScroll(value) : value)
            if (this.activeItem !== value) {
                this.activeItem = bound(value, 0, this.data.length - 1)
            }
        },
        scrollValue(value) {
            this.switchTo(value)
        },
    },
    methods: {
        buefyClass,
        getSlidePartClass(index: number) {
            const isActive = (this.asIndicator ? this.activeItem : this.scrollIndex) === index
            const classes = ['carousel-slide', { 'is-active': isActive }]
            return this.buefyClass('carousel-list.slide', classes, isActive)
        },
        getArrowPartAttrs(direction: 'previous' | 'next', classes: string) {
            return getRootPartAttrs(this, 'carousel-list.arrow', classes, direction)
        },
        /*
         * The keys of an item can come from a user of the app. Others, such as `innerHTML` or
         * `onclick`, could run scripts. A function can't come from JSON, so listeners are safe.
         * The `v-if` of the slot is for custom elements: there, a slot is an element too, and gets
         * every key of the item.
         */
        getImageAttrs(item?: object | null): Record<string, unknown> {
            return Object.fromEntries(
                Object.entries(item ?? {}).filter(
                    ([key, value]) =>
                        IMAGE_PROPS.has(camelize(key)) ||
                        IMAGE_ATTRS.includes(key) ||
                        /^(data|aria)-[\w-]+$/.test(key) ||
                        (/^on[A-Z]/.test(key) &&
                            [value].flat().every((handler) => typeof handler === 'function')),
                ),
            )
        },
        resized() {
            this.windowWidth = window.innerWidth
        },
        switchTo(newIndex: number) {
            if (newIndex === this.scrollIndex || isNaN(newIndex)) {
                return
            }

            if (this.settings.repeat) {
                // `total` is negative with fewer items than `itemsToShow`
                newIndex = mod(newIndex, Math.max(this.total, 0) + 1)
            }
            newIndex = bound(newIndex, 0, this.total)
            const hasScrolled = newIndex !== this.scrollIndex
            this.scrollIndex = newIndex
            if (!this.asIndicator && this.modelValue !== newIndex) {
                this.$emit('update:modelValue', newIndex)
            }
            if (hasScrolled) {
                this.$emit('updated:scroll', newIndex)
            }
        },
        /**
         * Puts the active slide left of the middle, but never partly out of view. That would happen
         * with fewer than 3 slides, or when a breakpoint shows fewer than `itemsToShow`.
         */
        getIndicatorScroll(index: number) {
            const { itemsToShow, repeat } = this.settings
            const middle = index - (this.itemsToShow - 3) / 2
            const scroll = Math.min(Math.max(middle, index + 1 - itemsToShow), index)
            if (repeat) {
                // switchTo() goes around at the ends, which is fine in a short list that still
                // shows the slide there
                const wrapped = bound(mod(scroll, Math.max(this.total, 0) + 1), 0, this.total)
                if (wrapped <= index && index + 1 <= wrapped + itemsToShow) return scroll
            }
            return bound(scroll, 0, this.total)
        },
        next() {
            this.switchTo(this.scrollIndex + this.settings.itemsToList)
        },
        prev() {
            this.switchTo(this.scrollIndex - this.settings.itemsToList)
        },
        checkAsIndicator(value: number, event: MouseEvent | TouchEvent) {
            if (!this.asIndicator) return
            // also for a press that chooses nothing, see onSlideClick()
            this.isPressEnding = true
            setTimeout(() => {
                this.isPressEnding = false
            })

            const dragEndX = (event as TouchEvent).changedTouches
                ? (event as TouchEvent).changedTouches[0].clientX
                : (event as MouseEvent).clientX
            const { pressX, pressTime } = this
            this.pressX = null
            // only a short press that barely moved counts as a click (#4414)
            if (
                pressX === null ||
                this.hasDragged ||
                Date.now() - pressTime > 2000 ||
                Math.abs(pressX - dragEndX) > CLICK_TOLERANCE
            )
                return

            this.dragX = false
            this.hold = 0
            event.preventDefault()
            this.selectItem(value)
        },
        selectItem(value: number) {
            // Make the item appear in the middle
            this.activeItem = value

            this.$emit('switch', value)
        },
        getButtonAttrs(item: { alt?: string } | undefined, index: number) {
            return {
                role: 'button',
                tabindex: 0,
                // the content of the slot is the name
                'aria-label': this.$slots.item ? undefined : item?.alt || String(index + 1),
                'aria-current': this.activeItem === index || undefined,
            }
        },
        /**
         * Assistive technology clicks a button without pressing the mouse, so there is no `mouseup`
         * to choose the slide.
         */
        onSlideClick(index: number, event: MouseEvent) {
            if (!this.asIndicator || event.detail !== 0) return
            // a BCarousel around the list clicks once more during each release
            if (this.isPressEnding) return
            // the keyboard also clicks the controls in the slot like this
            const control = (event.target as Element).closest(
                'a, button, input, label, select, summary, textarea, [tabindex]',
            )
            if (control === event.currentTarget) this.selectItem(index)
        },
        onSlideKeydown(index: number, event: KeyboardEvent) {
            if (!this.asIndicator) return
            // Space would scroll the page
            event.preventDefault()
            if (!event.repeat) this.selectItem(index)
        },
        /**
         * Tab also reaches the slides that are out of view. Only for the keyboard: a press of the
         * mouse doesn't move the focus.
         */
        showSlide(index: number) {
            if (!this.asIndicator) return
            const { itemsToShow } = this.settings
            if (index < this.scrollIndex) {
                this.switchTo(index)
            } else if (index + 1 > this.scrollIndex + itemsToShow) {
                this.switchTo(index + 1 - itemsToShow)
            }
        },
        /**
         * Browsers scroll the list to an element that gets the focus, although it hides what
         * doesn't fit. The slides would then be moved twice.
         */
        undoScroll() {
            if (this.asIndicator) this.$el.scrollLeft = 0
        },
        // handle drag event
        dragStart(event: MouseEvent | TouchEvent) {
            if (
                this.dragging ||
                ((event as MouseEvent).button !== 0 && event.type !== 'touchstart')
            )
                return
            const touch = !!(event as TouchEvent).touches
            const startX = touch
                ? (event as TouchEvent).touches[0].clientX
                : (event as MouseEvent).clientX
            // recorded even without drag, so as-indicator clicks still work (#4414)
            this.pressX = startX
            this.pressTime = Date.now()
            this.hasDragged = false
            if (!this.settings.hasDrag) return
            this.hold = this.pressTime
            this.touch = touch
            this.dragX = startX
            this.isDragReversed = isMirrored(this.$el)
            if (touch) {
                window.addEventListener('touchmove', this.dragMove)
                window.addEventListener('touchend', this.dragEnd)
                window.addEventListener('touchcancel', this.dragEnd)
            } else {
                window.addEventListener('mousemove', this.dragMove)
                window.addEventListener('mouseup', this.dragEnd)
            }
        },
        dragMove(event: MouseEvent | TouchEvent) {
            if (!this.dragging) return
            const dragEndX = (event as TouchEvent).touches
                ? ((event as TouchEvent).changedTouches[0] || (event as TouchEvent).touches[0])
                      .clientX
                : (event as MouseEvent).clientX
            this.delta = this.isDragReversed ? dragEndX - +this.dragX : +this.dragX - dragEndX
            if (Math.abs(this.delta) > CLICK_TOLERANCE) this.hasDragged = true
            if (!(event as TouchEvent).touches) {
                event.preventDefault()
            }
        },
        dragEnd(event?: MouseEvent | TouchEvent) {
            // a finger lifting while others stay down doesn't end the drag (#4414)
            if (event?.type === 'touchend' && (event as TouchEvent).touches?.length > 0) return
            // Remove the window listeners before the early return: an indicator click
            // (checkAsIndicator) resets the drag state first, which used to leave them
            // attached (#4400)
            this.removeDragListeners()
            if (!this.dragging && !this.hold) return
            if (this.hold) {
                const signCheck = sign(this.delta)
                const results = Math.round(Math.abs(this.delta / this.itemWidth) + 0.15) // Hack
                this.switchTo(this.scrollIndex + signCheck * results)
            }
            this.delta = 0
            this.dragX = false
            this.hold = 0
        },
        /*
         * Browsers fire a click when the mouse is released after a drag. Keep it from
         * reaching the item under the pointer (#4122).
         */
        cancelClickAfterDrag(event: MouseEvent) {
            // keyboard and programmatic clicks have no detail, and never end a drag
            if (!this.hasDragged || event.detail === 0) return
            this.hasDragged = false
            event.preventDefault()
            event.stopPropagation()
        },
        removeDragListeners() {
            // remove both pairs, in case the input type changed between gestures
            window.removeEventListener('mousemove', this.dragMove)
            window.removeEventListener('mouseup', this.dragEnd)
            window.removeEventListener('touchmove', this.dragMove)
            window.removeEventListener('touchend', this.dragEnd)
            window.removeEventListener('touchcancel', this.dragEnd)
        },
        refresh() {
            this.$nextTick(() => {
                this.refresh_++
            })
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (typeof window !== 'undefined') {
            if (window.ResizeObserver) {
                this.observer = new ResizeObserver(this.refresh)
                this.observer.observe(this.$el)
            }
            window.addEventListener('resize', this.resized)
            document.addEventListener('animationend', this.refresh)
            document.addEventListener('transitionend', this.refresh)
            document.addEventListener('transitionstart', this.refresh)
            this.resized()
        }
        if (this.$attrs.config) {
            throw new Error('The config prop was removed, you need to use v-bind instead')
        }
    },
    beforeUnmount() {
        markUnmounting(this)
        if (typeof window !== 'undefined') {
            // may be unset if unmounted before mounted() ran (#4402)
            this.observer?.disconnect()
            window.removeEventListener('resize', this.resized)
            document.removeEventListener('animationend', this.refresh)
            document.removeEventListener('transitionend', this.refresh)
            document.removeEventListener('transitionstart', this.refresh)
            this.dragEnd()
        }
    },
})
</script>
