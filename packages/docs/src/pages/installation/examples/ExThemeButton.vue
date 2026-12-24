<template>
    <section class="section">
        <div class="container">
            <b-button
                :icon-left="isDark ? 'white-balance-sunny' : 'moon-waning-crescent'"
                rounded
                @click="toggle">
                {{ isDark ? 'Light mode' : 'Dark mode' }}
            </b-button>
        </div>
    </section>
</template>

<script>
import { defineComponent } from 'vue'
import { BButton } from 'buefy'

// localStorage throws when the browser blocks site data
function readTheme() {
    try {
        return localStorage.getItem('theme')
    } catch {
        return null
    }
}

function saveTheme(theme) {
    try {
        localStorage.setItem('theme', theme)
    } catch {
        // the theme lasts until the page is reloaded
    }
}

export default defineComponent({
    components: { BButton },
    data() {
        const stored = readTheme()
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        return {
            isDark: stored === 'dark' || (!stored && prefersDark),
        }
    },
    methods: {
        toggle() {
            this.isDark = !this.isDark
            const theme = this.isDark ? 'dark' : 'light'
            saveTheme(theme)
            document.documentElement.setAttribute('data-theme', theme)
        },
    },
})
</script>
