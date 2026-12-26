<template>
    <a class="skip-link" href="#main-content" @click.prevent="skipToContent">Skip to content</a>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

// Needs a `<main id="main-content" tabindex="-1">` on the same page.
export default defineComponent({
    name: 'SkipLink',
    methods: {
        skipToContent() {
            document.getElementById('main-content')?.focus()
        },
    },
})
</script>
