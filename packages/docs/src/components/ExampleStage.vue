<template>
    <div class="example-stage">
        <p v-if="isWide" class="example-scroll-hint">
            <b-icon icon="arrow-left-right" size="is-small" />
            <span>Scroll sideways to see all of it</span>
        </p>
        <div
            ref="box"
            class="example-component"
            :class="{ 'is-wide': isWide, 'is-paddingless': paddingless }"
            v-bind="attrs">
            <slot />
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent, markRaw } from 'vue'
import { BIcon } from 'buefy'

/**
 * Shows a running example, and scrolls sideways if the example is wider than the page.
 *
 * @remarks
 * The box doesn't scroll all the time, because a box that scrolls also cuts off the dropdowns and
 * tooltips that open over its edge.
 */
export default defineComponent({
    components: { BIcon },
    props: {
        /** Names the box for screen readers when it scrolls. */
        title: String,
        /** For an example that goes up to the edges. */
        paddingless: Boolean,
    },
    data() {
        return {
            isWide: false,
            resizeObserver: undefined as ResizeObserver | undefined,
        }
    },
    computed: {
        /** Only a box that scrolls gets a Tab stop. The arrow keys scroll it then. */
        attrs() {
            if (!this.isWide) return {}
            return {
                tabindex: 0,
                role: 'group',
                'aria-label': this.title ? `Example, ${this.title}` : 'Example',
            }
        },
    },
    methods: {
        checkWidth() {
            const box = this.$refs.box as HTMLElement | null
            if (!box) return
            // An open dropdown may be wider than the box. It closes again, and must not be cut off.
            const menus = box.querySelectorAll<HTMLElement>(
                '.dropdown:not(.is-inline) > .dropdown-menu',
            )
            if ([...menus].some((menu) => menu.offsetWidth > 0)) return
            this.isWide = box.scrollWidth > box.clientWidth + 1
        },
    },
    mounted() {
        // The height changes with the example, so this also sees data that loads later.
        // jsdom has no `ResizeObserver`.
        if ('ResizeObserver' in window) {
            this.resizeObserver = markRaw(new ResizeObserver(this.checkWidth))
            this.resizeObserver.observe(this.$refs.box as HTMLElement)
        }
        // The example gets wider with the font, and the size of the box may not change
        document.fonts?.ready.then(this.checkWidth)
    },
    beforeUnmount() {
        this.resizeObserver?.disconnect()
    },
})
</script>
