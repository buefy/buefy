<template>
    <section class="section">
        <div class="container">
            <b-field>
                <b-switch v-model="isDark" @update:model-value="onToggle"> Dark mode </b-switch>
            </b-field>
        </div>
    </section>
</template>

<script>
import { defineComponent } from 'vue'
import { BField, BSwitch } from 'buefy'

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
    components: { BField, BSwitch },
    data() {
        const stored = readTheme()
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        return {
            isDark: stored === 'dark' || (!stored && prefersDark),
        }
    },
    methods: {
        onToggle(isDark) {
            const theme = isDark ? 'dark' : 'light'
            saveTheme(theme)
            document.documentElement.setAttribute('data-theme', theme)
        },
    },
})
</script>
