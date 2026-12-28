<template>
    <button
        v-show="!isFooterVisible || isOpen || hasFocus"
        type="button"
        class="customizer-wrapper customizer-toggle"
        title="Customize theme"
        aria-haspopup="dialog"
        :aria-expanded="isOpen"
        @focus="hasFocus = true"
        @blur="hasFocus = false"
        @click="open">
        <b-icon icon="palette" />
    </button>
    <component :is="panel" v-if="panel" :open="isOpen" @close="isOpen = false" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import type { Component } from 'vue'
import { BIcon, ToastProgrammatic } from 'buefy'

/**
 * Opens the panel that changes the colors and sizes of these docs. The panel needs a list of all
 * CSS variables, so it loads when it opens for the first time. What the visitor chose is applied
 * without it, by `applyStoredLook()`.
 */
const panel = shallowRef<Component>()
const isOpen = ref(false)
// The button would cover the links of the footer. It stays while it has the focus, which would be
// lost otherwise, also when the panel closes and gives it back.
const isFooterVisible = ref(false)
const hasFocus = ref(false)
let observer: IntersectionObserver | undefined

async function open() {
    try {
        panel.value ??= (await import('./CustomizerPanel.vue')).default
    } catch (error) {
        // Offline, or the file has a new name since the page was opened
        console.error(error)
        new ToastProgrammatic().open({
            message: 'The customizer did not load. Reload the page and try again.',
            type: 'is-danger',
            duration: 6000,
        })
        return
    }
    isOpen.value = true
}

onMounted(() => {
    const footer = document.querySelector('footer.footer')
    if (!footer) return
    observer = new IntersectionObserver(([entry]) => {
        isFooterVisible.value = entry.isIntersecting
    })
    observer.observe(footer)
})
onBeforeUnmount(() => observer?.disconnect())
</script>
