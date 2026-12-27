<template>
    <b-navbar-dropdown
        class="version-menu"
        collapsible
        right
        role="button"
        :active="isOpen"
        :aria-expanded="isOpen"
        aria-controls="version-menu-list"
        @active-change="isOpen = $event"
        @keydown.space.prevent="isOpen = !isOpen"
        @keydown.esc="isOpen = false">
        <template #label>
            <span class="version-menu-prefix">Buefy version</span>
            <span class="version-menu-label">{{ label }}</span>
        </template>

        <ul id="version-menu-list" class="version-menu-list" aria-label="Buefy versions">
            <li v-for="item in items" :key="item.id">
                <a
                    class="navbar-item"
                    :href="item.href"
                    :aria-current="item.isCurrent ? 'true' : undefined">
                    <b-icon
                        class="version-menu-check"
                        :icon="item.isCurrent ? 'check' : ''"
                        size="is-small"
                        aria-hidden="true" />
                    <span class="version-menu-name">{{ item.name }}</span>
                    <span v-for="tag in item.tags" :key="tag" class="tag is-rounded">
                        {{ tag }}
                    </span>
                    <span v-if="item.note" class="version-menu-note">{{ item.note }}</span>
                </a>
            </li>
            <li v-for="link in manifest?.external" :key="link.url" class="is-external">
                <a class="navbar-item" :href="link.url" target="_blank" rel="noopener">
                    <b-icon class="version-menu-check" icon="" size="is-small" aria-hidden="true" />
                    <span class="version-menu-name">{{ link.label }}</span>
                    <span class="version-menu-note">
                        <span class="is-sr-only">(opens in a new tab)</span>
                        <b-icon icon="open-in-new" size="is-small" aria-hidden="true" />
                    </span>
                </a>
            </li>
            <li class="is-external">
                <a
                    class="navbar-item"
                    href="https://github.com/buefy/buefy/releases"
                    target="_blank"
                    rel="noopener">
                    <b-icon class="version-menu-check" icon="" size="is-small" aria-hidden="true" />
                    <span class="version-menu-name">Changelog</span>
                    <span class="version-menu-note">
                        <span class="is-sr-only">(opens in a new tab)</span>
                        <b-icon icon="open-in-new" size="is-small" aria-hidden="true" />
                    </span>
                </a>
            </li>
        </ul>
        <p class="version-menu-meta">Built on Bulma {{ bulmaVersion }}</p>
    </b-navbar-dropdown>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { BIcon, BNavbarDropdown } from 'buefy'
import bulmaPackage from 'bulma/package.json'

import { BUILD_VERSION, pageIn, useVersions } from '@/composables/useVersions'

const route = useRoute()
const { manifest, current } = useVersions()
const isOpen = ref(false)
const bulmaVersion = bulmaPackage.version

const label = computed(() => (current.value?.id === 'next' ? 'next' : `v${BUILD_VERSION}`))

const items = computed(() => {
    const versions = manifest.value?.versions ?? []
    return versions.map((version) => {
        const isCurrent = version === current.value
        const hasPage = version.pages.includes(route.path)
        return {
            id: version.id,
            name: version.id === 'next' ? 'Next' : version.version,
            tags: version.tags,
            isCurrent,
            href: pageIn(version, route.path, route.hash),
            note:
                version.id === 'next' ? 'unreleased' : !isCurrent && !hasPage ? 'no such page' : '',
        }
    })
})
</script>

<style lang="scss">
.version-menu {
    .version-menu-label,
    .version-menu-name {
        font-variant-numeric: tabular-nums;
    }
    .version-menu-list {
        margin: 0;
        list-style: none;
    }
    .is-external:first-of-type,
    li:not(.is-external) + .is-external {
        margin-top: 0.5rem;
        padding-top: 0.5rem;
        border-top: 1px solid var(--bulma-border-weak, #ededed);
    }
    .version-menu-check {
        flex: none;
        color: var(--bulma-primary, #7957d5);
    }
    .version-menu-note {
        display: inline-flex;
        margin-left: auto;
        padding-left: 1.5rem;
        font-size: 0.75rem;
        opacity: 0.8;
    }
    .version-menu-meta {
        padding: 0.5rem 1rem 0 2.5rem;
        font-size: 0.75rem;
        opacity: 0.8;
    }
    // In the navbar there is no room for it. In the phone's menu it tells what "next" means.
    .version-menu-prefix {
        margin-right: 0.375rem;
    }
    @media screen and (min-width: 1024px) {
        .version-menu-prefix {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    }
    .tag {
        height: 1.5em;
        font-size: 0.6875rem;
    }
}

// Bulma paints the links of a dropdown in the navbar's own color when the navbar is
// transparent, which turns this list into solid purple blocks
.navbar.navbar .version-menu .navbar-dropdown {
    min-width: 15rem;
    color: var(--bulma-text, #404654);

    a.navbar-item {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 1rem;
        background-color: transparent;
        color: var(--bulma-text-strong, #2e333d);
        white-space: nowrap;

        &:hover,
        &:focus-visible {
            background-color: var(--bulma-background, #f5f5f5);
        }
        &:focus-visible {
            outline: 2px solid var(--bulma-primary, #7957d5);
            outline-offset: -2px;
        }
        &[aria-current] {
            font-weight: 700;
        }
    }

    // On phones the list is part of the opened navbar, which has the navbar's colors
    @media screen and (max-width: 1023px) {
        padding-bottom: 0.75rem;
        color: inherit;

        a.navbar-item {
            padding-left: 1.5rem;
            color: inherit;

            &:hover,
            &:focus-visible {
                background-color: rgba(128, 128, 128, 0.2);
            }
        }
        .version-menu-check {
            color: inherit;
        }
        .version-menu-meta {
            padding-left: 3rem;
        }
        .is-external {
            border-top-color: rgba(128, 128, 128, 0.35) !important;
        }
    }
}
</style>
