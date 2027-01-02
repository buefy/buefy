<template>
    <figure :class="rootPartClass" :style="figureStyles">
        <figcaption v-if="isCaptionFirst">
            <slot name="caption" />
        </figcaption>
        <transition name="fade">
            <img
                v-if="isDisplayed"
                :srcset="computedSrcset"
                :src="computedSrc"
                :alt="alt"
                :class="[imgPartClass, customClass]"
                :width="computedWidth"
                :sizes="computedSizes"
                :loading="computedNativeLazy"
                @load="onLoad"
                @error="onError" />
        </transition>
        <transition name="fade">
            <slot v-if="isPlaceholderDisplayed" name="placeholder">
                <img :src="computedPlaceholder" :alt="alt" :class="placeholderPartClass" />
            </slot>
        </transition>
        <figcaption v-if="isCaptionLast">
            <slot name="caption" />
        </figcaption>
    </figure>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import { currentConfig, withConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { isWebpSupported } from '../../utils/helpers'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

// TODO: move to config
// - BULMA_KNOWN_RATIO
// - BulmaKnownRatio
// - isBulmaKnownRatio
// `2by1` is left out: images with it are drawn with `padding-top` in 3.x, and the class of Bulma would
// give them another height with `:responsive="false"` or a caption.
const BULMA_KNOWN_RATIO = [
    'square',
    '1by1',
    '5by4',
    '4by3',
    '3by2',
    '5by3',
    '16by9',
    '3by1',
    '4by5',
    '3by4',
    '2by3',
    '3by5',
    '9by16',
    '1by2',
    '1by3',
] as const

type BulmaKnownRatio = (typeof BULMA_KNOWN_RATIO)[number]

function isBulmaKnownRatio(value: unknown): value is BulmaKnownRatio {
    return BULMA_KNOWN_RATIO.indexOf(value as BulmaKnownRatio) !== -1
}

/* Type of the `srcsetFormatter` prop. */
export type SrcsetFormatter = (
    src: string,
    size: number,
    vm: { formatSrcset: (src: string, size: number) => string },
) => string

// the options of the app are used if they are set
const configuredSrcsetFormatter: SrcsetFormatter = withConfig(
    (config, src: string, size: number, vm: Parameters<SrcsetFormatter>[2]) => {
        if (typeof config.defaultImageSrcsetFormatter === 'function') {
            return config.defaultImageSrcsetFormatter(src, size)
        } else {
            return vm.formatSrcset(src, size)
        }
    },
)

export default defineComponent({
    name: 'BImage',
    props: {
        src: String,
        alt: String,
        srcFallback: String,
        webpFallback: {
            type: String,
            default: () => {
                return currentConfig().defaultImageWebpFallback
            },
        },
        lazy: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultImageLazy
            },
        },
        responsive: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultImageResponsive
            },
        },
        ratio: {
            type: String,
            default: () => {
                return currentConfig().defaultImageRatio
            },
        },
        placeholder: String,
        srcset: String,
        srcsetSizes: Array as PropType<number[]>,
        srcsetFormatter: {
            type: Function as PropType<SrcsetFormatter>,
            default: configuredSrcsetFormatter,
        },
        rounded: {
            type: Boolean,
            default: false,
        },
        captionFirst: {
            type: Boolean,
            default: false,
        },
        customClass: String,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        load: (event: Event, src?: string) => true,
        error: (event: Event, src?: string) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            clientWidth: 0,
            webpSupportVerified: false,
            webpSupported: false,
            useNativeLazy: false,
            observer: null as IntersectionObserver | null,
            inViewPort: false,
            loaded: false,
            failed: false,
        }
    },
    computed: {
        ratioPattern() {
            // the limit keeps a very long text from blocking the page or a server
            return /([0-9]{1,9})by([0-9]{1,9})/
        },
        hasRatio() {
            return this.ratio != null && this.ratioPattern.test(this.ratio)
        },
        rootPartClass(): CssClasses {
            return this.buefyClass('image', ['b-image-wrapper', this.figureClasses])
        },
        imgPartClass(): CssClasses {
            return this.buefyClass('image.img', this.ownImgClasses)
        },
        placeholderPartClass(): CssClasses {
            return this.buefyClass(
                'image.placeholder',
                [this.ownImgClasses, 'placeholder'],
                undefined,
                this.customClass,
            )
        },
        figureClasses() {
            const classes: Record<string, boolean> = { image: this.responsive }
            if (this.hasRatio && isBulmaKnownRatio(this.ratio)) {
                classes[`is-${this.ratio}`] = true
            }
            return classes
        },
        figureStyles() {
            if (this.hasRatio && !isBulmaKnownRatio(this.ratio)) {
                const ratioValues = this.ratioPattern.exec(this.ratio)!
                return {
                    paddingTop: `${(+ratioValues[2] / +ratioValues[1]) * 100}%`,
                }
            }
            return undefined
        },
        ownImgClasses(): Record<string, boolean> {
            return { 'is-rounded': this.rounded, 'has-ratio': this.hasRatio }
        },
        /** Buefy doesn't use it. It is for components that extend this one with their own template. */
        imgClasses(): Record<string, boolean> {
            return {
                ...this.ownImgClasses,
                ...(this.customClass ? { [this.customClass]: !!this.customClass } : {}),
            }
        },
        srcExt() {
            return this.getExt(this.src)
        },
        isWepb() {
            return this.srcExt === 'webp'
        },
        computedSrc() {
            let src = this.src
            if (this.failed && this.srcFallback) {
                src = this.srcFallback
            }
            if (!this.webpSupported && this.isWepb && this.webpFallback) {
                if (this.webpFallback.startsWith('.')) {
                    return src!.replace(/\.webp/gi, `${this.webpFallback}`)
                }
                return this.webpFallback
            }
            return src
        },
        computedWidth() {
            if (this.responsive && this.clientWidth > 0) {
                return this.clientWidth
            }
            return undefined
        },
        computedNativeLazy() {
            if (this.lazy && this.useNativeLazy) {
                return 'lazy'
            }
            return undefined
        },
        isDisplayed() {
            return (
                (this.webpSupportVerified || !this.isWepb) &&
                (!this.lazy || this.useNativeLazy || this.inViewPort)
            )
        },
        placeholderExt() {
            if (this.placeholder) {
                return this.getExt(this.placeholder)
            }
            return undefined
        },
        isPlaceholderWepb() {
            if (this.placeholder) {
                return this.placeholderExt === 'webp'
            }
            return false
        },
        needsWebpSupport() {
            return this.isWepb || this.isPlaceholderWepb
        },
        computedPlaceholder() {
            if (
                !this.webpSupported &&
                this.isPlaceholderWepb &&
                this.webpFallback &&
                this.webpFallback.startsWith('.')
            ) {
                return this.placeholder!.replace(/\.webp/gi, `${this.webpFallback}`)
            }
            return this.placeholder
        },
        isPlaceholderDisplayed() {
            return (
                !this.loaded &&
                (this.$slots.placeholder ||
                    (this.placeholder && (this.webpSupportVerified || !this.isPlaceholderWepb)))
            )
        },
        computedSrcset() {
            // `srcset` takes precedence over `src` in browsers
            if (this.srcset && !(this.failed && this.srcFallback)) {
                if (
                    !this.webpSupported &&
                    this.isWepb &&
                    this.webpFallback &&
                    this.webpFallback.startsWith('.')
                ) {
                    return this.srcset.replace(/\.webp/gi, `${this.webpFallback}`)
                }
                return this.srcset
            }
            if (
                this.srcsetSizes &&
                Array.isArray(this.srcsetSizes) &&
                this.srcsetSizes.length > 0
            ) {
                return this.srcsetSizes
                    .map((size) => {
                        return `${this.srcsetFormatter(this.computedSrc!, size, this)} ${size}w`
                    })
                    .join(',')
            }
            return undefined
        },
        computedSizes() {
            if (this.computedSrcset && this.computedWidth) {
                return `${this.computedWidth}px`
            }
            return undefined
        },
        isCaptionFirst() {
            return this.$slots.caption && this.captionFirst
        },
        isCaptionLast() {
            return this.$slots.caption && !this.captionFirst
        },
    },
    watch: {
        src() {
            this.failed = false
        },
        srcset() {
            this.failed = false
        },
        // not `src`: the browser only loads, and emits `load`, when the rendered URL changes
        computedSrc() {
            this.loaded = false
        },
        needsWebpSupport() {
            this.verifyWebpSupport()
        },
    },
    methods: {
        buefyClass,
        verifyWebpSupport() {
            if (!this.needsWebpSupport || this.webpSupportVerified) return
            isWebpSupported().then((supported) => {
                this.webpSupportVerified = true
                this.webpSupported = supported
            })
        },
        getExt(filename?: string, clean = true) {
            if (filename) {
                const noParam = clean ? filename.split('?')[0] : filename
                return noParam.split('.').pop()
            }
            return ''
        },
        setWidth() {
            this.clientWidth = this.$el.clientWidth
        },
        formatSrcset(src: string, size: number) {
            const ext = this.getExt(src, false)
            const name = src.split('.').slice(0, -1).join('.')
            return `${name}-${size}.${ext}`
        },
        onLoad(event: Event) {
            this.loaded = true
            this.emitSrc(event, (src) => this.$emit('load', event, src))
        },
        onError(event: Event) {
            this.emitSrc(event, (src) => this.$emit('error', event, src))
            if (!this.failed) {
                this.failed = true
            }
        },
        emitSrc(event: Event, emit: (src?: string) => void) {
            const target = event.target! as HTMLImageElement
            emit(target.currentSrc || target.src || this.computedSrc)
        },
    },
    created() {
        this.verifyWebpSupport()
        if (this.lazy) {
            // We use native lazy loading if supported
            // We try to use Intersection Observer if native lazy loading is not supported
            // We use the lazy attribute anyway if we cannot detect support (SSR for example).
            const nativeLazySupported =
                typeof window !== 'undefined' &&
                'HTMLImageElement' in window &&
                'loading' in HTMLImageElement.prototype
            const intersectionObserverSupported =
                typeof window !== 'undefined' && 'IntersectionObserver' in window
            if (!nativeLazySupported && intersectionObserverSupported) {
                this.observer = new IntersectionObserver((events) => {
                    const { target, isIntersecting } = events[0]
                    if (isIntersecting && !this.inViewPort) {
                        this.inViewPort = true
                        this.observer!.unobserve(target)
                    }
                })
            } else {
                this.useNativeLazy = true
            }
        }
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (this.lazy && this.observer) {
            this.observer.observe(this.$el)
        }
        this.setWidth()
        if (typeof window !== 'undefined') {
            window.addEventListener('resize', this.setWidth)
        }
    },
    beforeUnmount() {
        markUnmounting(this)
        if (this.observer) {
            this.observer.disconnect()
        }
        if (typeof window !== 'undefined') {
            window.removeEventListener('resize', this.setWidth)
        }
    },
})
</script>
