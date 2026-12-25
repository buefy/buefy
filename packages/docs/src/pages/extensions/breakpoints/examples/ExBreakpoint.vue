<template>
    <section class="content has-text-centered">
        <p class="title is-4">
            Screen size: <b>{{ breakpoint }}</b>
        </p>
        <p v-if="breakpoint === 'mobile'">This text is only here on mobile.</p>
        <p v-else>This text is here on every screen that is wider than mobile.</p>
        <p>Change the width of the window to see it change.</p>
    </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// The breakpoints of Bulma, widest first. Change them if you changed the Sass variables.
const breakpoints = [
    { name: 'fullhd', minWidth: 1408 },
    { name: 'widescreen', minWidth: 1216 },
    { name: 'desktop', minWidth: 1024 },
    { name: 'tablet', minWidth: 769 },
]

function useBreakpoint() {
    // the server doesn't know the screen, so it renders this value
    const breakpoint = ref('mobile')
    let queries: MediaQueryList[] = []

    const update = () => {
        const index = queries.findIndex((query) => query.matches)
        breakpoint.value = breakpoints[index]?.name ?? 'mobile'
    }

    onMounted(() => {
        queries = breakpoints.map(({ minWidth }) => matchMedia(`(min-width: ${minWidth}px)`))
        queries.forEach((query) => query.addEventListener('change', update))
        update()
    })
    onBeforeUnmount(() => {
        queries.forEach((query) => query.removeEventListener('change', update))
    })

    return breakpoint
}

const breakpoint = useBreakpoint()
</script>
