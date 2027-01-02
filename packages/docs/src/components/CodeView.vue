<template>
    <div class="codeview">
        <div v-if="title" class="codeview-title">
            {{ title }}
        </div>
        <figure class="highlight" :class="figureClasses">
            <div v-if="isOpen" class="button-container">
                <b-button
                    ref="copy"
                    type="is-text"
                    size="is-small"
                    class="copy-code"
                    label="Copy" />
                <b-button
                    v-if="!expanded"
                    type="is-text"
                    size="is-small"
                    label="Hide"
                    @click="toggle(false)" />
            </div>
            <pre
                v-highlight.lazy><code ref="code" :class="lang" v-bind="scrollAttrs">{{ code }}</code></pre>
            <button v-if="!isOpen" ref="show" class="codeview-showcode" @click="toggle(true)">
                <b-icon icon="code-tags" size="is-small" custom-class="mdi-18px" />
                <span>Show code</span>
            </button>
            <button v-if="isExpanded && !expanded" class="codeview-hidecode" @click="toggle(false)">
                <b-icon icon="eye-off-outline" size="is-small" custom-class="mdi-18px" />
                <span>Hide code</span>
            </button>
        </figure>
    </div>
</template>

<script lang="ts">
import { defineComponent, markRaw } from 'vue'
import { BButton, BIcon } from 'buefy'

import vHighlight from '@/utils/vHighlight'

let fontsReady: Promise<unknown> | undefined
/**
 * Only the first block asks, after the page is on screen. `document.fonts.ready` lays out the
 * page every time, which took longer than anything else on a page with 18 examples.
 */
function whenFontsReady(callback: () => void) {
    fontsReady ??= new Promise((resolve) => {
        // A unit test may be over by then, and its document gone
        requestAnimationFrame(() => setTimeout(() => resolve(globalThis.document?.fonts?.ready)))
    })
    void fontsReady.then(callback)
}

export default defineComponent({
    components: {
        BButton,
        BIcon,
    },
    directives: { highlight: vHighlight },
    props: {
        lang: {
            type: String,
            default: 'html',
        },
        bordered: Boolean,
        code: String,
        expanded: Boolean,
        title: String,
    },
    data() {
        return {
            isExpanded: false,
            isScrollable: false,
            resizeObserver: undefined as ResizeObserver | undefined,
        }
    },
    computed: {
        /** A folded block has no buttons under its cover, where Tab would still find them. */
        isOpen() {
            return this.isExpanded || this.expanded
        },
        figureClasses() {
            return {
                'is-collapsed': !this.bordered && !this.expanded,
                'is-expanded': this.isOpen,
            }
        },
        /**
         * Lets people scroll with the arrow keys. Only a block that scrolls gets a Tab stop, or the
         * keyboard would have a long way through a page of short ones.
         */
        scrollAttrs() {
            if (!this.isScrollable || !this.isOpen) return {}
            return { tabindex: 0, role: 'group', 'aria-label': this.title || `Code, ${this.lang}` }
        },
    },
    methods: {
        /** Moves the focus, because the button that was pressed is gone afterwards. */
        async toggle(isExpanded: boolean) {
            this.isExpanded = isExpanded
            await this.$nextTick()
            const next = isExpanded
                ? (this.$refs.copy as InstanceType<typeof BButton>).$el
                : this.$refs.show
            ;(next as HTMLElement).focus({ preventScroll: true })
        },
        checkScroll() {
            const code = this.$refs.code as HTMLElement | null
            // Asking for the size makes the browser lay out the page, and a folded block has no
            // use for the answer
            if (!code || !this.isOpen) return
            this.isScrollable =
                code.scrollWidth > code.clientWidth || code.scrollHeight > code.clientHeight
        },
    },
    mounted() {
        // Also runs when a tab with the block in it opens. jsdom has no `ResizeObserver`.
        if ('ResizeObserver' in window) {
            this.resizeObserver = markRaw(new ResizeObserver(this.checkScroll))
            this.resizeObserver.observe(this.$refs.code as HTMLElement)
        }
        // The width of the text changes with the font, and the size of the block may not
        whenFontsReady(this.checkScroll)
    },
    updated() {
        this.checkScroll()
    },
    beforeUnmount() {
        this.resizeObserver?.disconnect()
    },
})
</script>
