<template>
    <section>
        <b-field>
            <b-theme-switcher v-model="theme" />
        </b-field>
        <p>
            Choice: <strong>{{ theme }}</strong>
        </p>
        <p>
            Shown: <strong>{{ isDark ? 'dark' : 'light' }}</strong>
        </p>
    </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { BField, BThemeSwitcher } from 'buefy'

const theme = ref('system')

// Move this function to its own file to use it in several components
function useIsDark() {
    const dark = ref(false)
    let observer: MutationObserver | undefined
    let systemDark: MediaQueryList | undefined

    function update() {
        // Bulma's light and dark themes set this variable to `light` or `dark`
        const brightness = getComputedStyle(document.documentElement).getPropertyValue(
            '--bulma-scheme-brightness',
        )
        dark.value = brightness.trim() === 'dark'
    }

    // Not earlier: a server has no document
    onMounted(() => {
        update()
        // A theme switcher has set or removed `data-theme`
        observer = new MutationObserver(update)
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme'],
        })
        // The system has changed between light and dark
        systemDark = window.matchMedia('(prefers-color-scheme: dark)')
        systemDark.addEventListener('change', update)
    })

    onBeforeUnmount(() => {
        observer?.disconnect()
        systemDark?.removeEventListener('change', update)
    })

    return dark
}

const isDark = useIsDark()
</script>
