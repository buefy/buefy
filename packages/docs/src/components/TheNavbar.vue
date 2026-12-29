<template>
    <b-navbar
        ref="navbar"
        v-model="isMenuOpen"
        class="docs-navbar"
        :type="isLight ? 'is-primary' : ''"
        :transparent="isLight"
        wrapper-class="container"
        spaced
        shadow>
        <template #brand>
            <b-navbar-item
                tag="router-link"
                to="/"
                active-class=""
                title="Buefy: lightweight UI components for Vue.js based on Bulma">
                <img
                    v-if="isLight"
                    src="../assets/buefy-light.png"
                    alt="Buefy"
                    width="82"
                    height="32" />
                <img v-else src="../assets/buefy.png" alt="Buefy" width="82" height="32" />
            </b-navbar-item>

            <b-navbar-item
                tag="a"
                href="https://github.com/buefy/buefy"
                target="_blank"
                title="GitHub"
                aria-label="Buefy on GitHub">
                <b-icon icon="github" />
            </b-navbar-item>

            <b-navbar-item
                tag="a"
                href="https://discord.buefy.org/"
                target="_blank"
                title="Discord"
                aria-label="Buefy on Discord">
                <b-icon icon="discord" />
            </b-navbar-item>

            <b-navbar-item
                tag="a"
                href="https://x.com/buefycss"
                target="_blank"
                title="X"
                aria-label="Buefy on X">
                <b-icon pack="fa" custom-class="fa-brands" icon="x-twitter" />
            </b-navbar-item>

            <!-- One in the bar on small screens, where the rest is behind the burger -->
            <button
                type="button"
                class="navbar-item docs-search-button is-hidden-desktop"
                v-bind="searchButton"
                @click="openSearch">
                <b-icon icon="magnify" aria-hidden="true" />
            </button>
        </template>

        <template #end>
            <b-navbar-item tag="router-link" to="/" class="is-home" :active="$route.path === '/'">
                Home
            </b-navbar-item>

            <b-navbar-item
                tag="router-link"
                to="/documentation"
                v-bind="currentIn('documentation')">
                Documentation
            </b-navbar-item>

            <b-navbar-item tag="router-link" :to="{ name: 'learn' }" v-bind="currentIn('learn')">
                Learn
            </b-navbar-item>

            <b-navbar-item
                tag="router-link"
                :to="{ name: 'playground' }"
                v-bind="currentIn('playground')">
                Playground
            </b-navbar-item>

            <b-navbar-item tag="router-link" to="/extensions" v-bind="currentIn('extensions')">
                Extensions
            </b-navbar-item>

            <b-navbar-item tag="router-link" to="/expo" v-bind="currentIn('expo')">
                Expo
            </b-navbar-item>

            <!-- Phones only. On desktop the sidebar of the docs has it. -->
            <VersionMenu placement="navbar" />

            <button
                type="button"
                class="navbar-item docs-search-button is-hidden-touch"
                v-bind="searchButton"
                @click="openSearch">
                <b-icon icon="magnify" aria-hidden="true" />
            </button>

            <b-navbar-item tag="div">
                <router-link to="/documentation/start" class="navbar-cta">
                    Get Started
                </router-link>
            </b-navbar-item>

            <div class="navbar-item">
                <ThemeSwitcher />
            </div>
        </template>
    </b-navbar>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BNavbar, BNavbarItem, BIcon } from 'buefy'

import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import VersionMenu from '@/components/VersionMenu.vue'
import { isMacOS, useSearch } from '@/composables/useSearch'
import { useTheme } from '@/composables/useTheme'

export default defineComponent({
    components: { BNavbar, BNavbarItem, BIcon, ThemeSwitcher, VersionMenu },
    data() {
        return {
            isMenuOpen: false,
            isLight: useTheme().isLight,
            openSearch: useSearch().open,
            searchButton: {
                'aria-label': 'Search the docs',
                'aria-haspopup': 'dialog' as const,
                'aria-keyshortcuts': isMacOS ? 'Meta+K /' : 'Control+K /',
                title: `Search (${isMacOS ? '⌘' : 'Ctrl+'}K)`,
            },
        }
    },
    methods: {
        /** The page itself has `aria-current="page"` from its link. */
        currentIn(section: string) {
            const name = String(this.$route.name)
            if (!name.startsWith(`${section}/`)) return { active: name === section }
            return { active: true, 'aria-current': 'true' as const }
        },
        closeMenu() {
            this.isMenuOpen = false
        },
        onScroll() {
            const navEl = (this.$refs.navbar as InstanceType<typeof BNavbar>).$el as HTMLElement
            // From the navbar's own top, because an announcement can sit above it
            navEl.classList.toggle('is-scrolled', navEl.getBoundingClientRect().top < -60)
        },
    },
    mounted() {
        this.$eventHub.on('navigate', this.closeMenu)

        // Apply scroll-blur class directly on the underlying <nav> element
        // since BNavbar uses a render function (class fallthrough isn't guaranteed)
        const navEl = (this.$refs.navbar as InstanceType<typeof BNavbar>).$el as HTMLElement
        navEl.classList.add('docs-navbar')
        window.addEventListener('scroll', this.onScroll, { passive: true })
    },
    beforeUnmount() {
        this.$eventHub.off('navigate', this.closeMenu)
        window.removeEventListener('scroll', this.onScroll)
    },
})
</script>
