<template>
    <div
        ref="root"
        class="version-menu"
        :class="`is-in-${placement}`"
        @keydown.esc="close"
        @focusout="onFocusout">
        <button
            ref="trigger"
            type="button"
            class="version-menu-button"
            :aria-expanded="isOpen"
            :aria-controls="listId"
            @click="isOpen = !isOpen">
            <span class="version-menu-prefix">Version:</span>
            <span class="version-menu-name">{{ name }}</span>
            <span v-if="status" class="version-menu-status">{{ status }}</span>
            <b-icon
                class="version-menu-arrow"
                :icon="isOpen ? 'chevron-up' : 'chevron-down'"
                size="is-small"
                aria-hidden="true" />
        </button>

        <!-- hidden with `display`, so that the links of a closed menu can't get focus -->
        <div v-show="isOpen" :id="listId" class="version-menu-popup">
            <ul class="version-menu-list" aria-label="Buefy versions">
                <VersionMenuItem v-for="item in items.main" :key="item.id" v-bind="item" />
                <li v-if="items.others.length">
                    <button
                        type="button"
                        class="version-menu-more"
                        :aria-expanded="showsOthers"
                        :aria-controls="`${listId}-others`"
                        @click="showsOthers = !showsOthers">
                        Other versions
                        <b-icon
                            class="version-menu-arrow"
                            :icon="showsOthers ? 'chevron-up' : 'chevron-down'"
                            size="is-small"
                            aria-hidden="true" />
                    </button>
                    <ul v-show="showsOthers" :id="`${listId}-others`" aria-label="Other versions">
                        <VersionMenuItem
                            v-for="item in items.others"
                            :key="item.id"
                            v-bind="item" />
                    </ul>
                </li>
                <li
                    v-for="(link, index) in links"
                    :key="link.url"
                    :class="{ 'has-divider': index === 0 }">
                    <a :href="link.url" target="_blank" rel="noopener">
                        <b-icon
                            class="version-menu-check"
                            icon=""
                            size="is-small"
                            aria-hidden="true" />
                        <span class="version-menu-name">{{ link.label }}</span>
                        <span class="version-menu-note">
                            <span class="is-sr-only">(opens in a new tab)</span>
                            <b-icon icon="open-in-new" size="is-small" aria-hidden="true" />
                        </span>
                    </a>
                </li>
            </ul>
            <p class="version-menu-meta">Built on Bulma {{ bulmaVersion }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { BIcon } from 'buefy'
import bulmaPackage from 'bulma/package.json'

import VersionMenuItem from '@/components/VersionMenuItem.vue'
import {
    BASE,
    BUILD_VERSION,
    isPrerelease,
    pageIn,
    splitVersions,
    useVersions,
} from '@/composables/useVersions'
import type { DocsVersion } from '@/composables/useVersions'

/**
 * The sidebar has it on desktop. Phones have no sidebar at the top of the page, so the
 * opened navbar has a second one. CSS shows one of the two, and each has its own ids.
 */
const props = defineProps<{ placement: 'sidebar' | 'navbar' }>()

const route = useRoute()
const { manifest, current } = useVersions()
const isOpen = ref(false)
const showsOthers = ref(false)
const root = ref<HTMLElement>()
const trigger = ref<HTMLElement>()
const listId = `version-menu-list-${props.placement}`
const bulmaVersion = bulmaPackage.version

// Known without the list of versions, so the button doesn't change when the list arrives
const isNext = BASE === '/next/'
// The row in the navbar says "Version:" in front, the button in the sidebar only to screen readers
const name =
    isNext && !isPrerelease(BUILD_VERSION)
        ? 'Next'
        : props.placement === 'navbar'
          ? BUILD_VERSION
          : `Buefy ${BUILD_VERSION}`
const status = computed(() => {
    if (isNext) return isPrerelease(BUILD_VERSION) ? 'next' : 'unreleased'
    // the docs at the root are the stable ones, also when the release is the latest too
    const tags = current.value?.tags ?? []
    return tags.includes('stable') ? 'stable' : (tags[0] ?? '')
})

const toItem = (version: DocsVersion) => {
    const isCurrent = version === current.value
    const isMainBranch = version.id === 'next'
    const isCandidate = isMainBranch && isPrerelease(version.version)
    const hasPage = version.pages.includes(route.path)
    let note = ''
    if (isMainBranch && !isCandidate) note = 'unreleased'
    else if (!isCurrent && !hasPage) note = 'no such page'
    return {
        id: version.id,
        name: isMainBranch && !isCandidate ? 'Next' : version.version,
        tags: isCandidate ? ['next'] : version.tags,
        isCurrent,
        href: pageIn(version, route.path, route.hash),
        note,
    }
}
const items = computed(() => {
    const { main, others } = splitVersions(manifest.value, current.value)
    return { main: main.map(toItem), others: others.map(toItem) }
})
const links = computed(() => [
    ...(manifest.value?.external ?? []),
    { label: 'Changelog', url: 'https://github.com/buefy/buefy/releases' },
])

function close() {
    if (!isOpen.value) return
    isOpen.value = false
    trigger.value!.focus()
}
function onFocusout({ relatedTarget }: FocusEvent) {
    // Tabbing out closes it. A click that moves focus nowhere doesn't, because the link
    // that was clicked would be hidden before the browser follows it.
    if (relatedTarget instanceof Node && !root.value!.contains(relatedTarget)) {
        isOpen.value = false
    }
}
function onPointerdown({ target }: Event) {
    if (target instanceof Node && !root.value?.contains(target)) isOpen.value = false
}
onMounted(() => document.addEventListener('pointerdown', onPointerdown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerdown))
</script>

<style lang="scss">
.version-menu {
    position: relative;

    .version-menu-button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        width: 100%;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
    }
    .version-menu-name {
        font-variant-numeric: tabular-nums;
    }
    .version-menu-arrow {
        flex: none;
        margin-left: auto;
    }
    // Doubled, to win over the sidebar's rules for its own lists of pages
    &.version-menu .version-menu-list {
        margin: 0;
        list-style: none;

        li {
            margin-bottom: 0;
            font-weight: 400;
        }
        .has-divider {
            margin-top: 0.5rem;
            padding-top: 0.5rem;
            border-top: 1px solid var(--bulma-border-weak, #ededed);
        }
        ul {
            margin: 0;
            list-style: none;
        }
        a,
        .version-menu-more {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            width: 100%;
            padding: 0.5rem 0.75rem;
            border: 0;
            border-radius: 0;
            background: none;
            color: inherit;
            font: inherit;
            cursor: pointer;
            white-space: nowrap;

            &:hover,
            &:focus-visible {
                background-color: rgba(128, 128, 128, 0.15);
                color: inherit;
            }
            &:focus-visible {
                outline: 2px solid currentColor;
                outline-offset: -2px;
            }
            &[aria-current] {
                font-weight: 700;
            }
        }
        // in line with the names above it, which have room for a check mark in front
        .version-menu-more {
            padding-left: 2.25rem;
        }
    }
    .version-menu-check {
        flex: none;
    }
    .version-menu-note {
        display: inline-flex;
        margin-left: auto;
        padding-left: 1rem;
        font-size: 0.75rem;
    }
    .version-menu-meta {
        padding: 0.5rem 0.75rem 0.25rem 2.25rem;
        font-size: 0.75rem;
    }
    .tag {
        height: 1.5em;
        font-size: 0.6875rem;
        font-weight: 400;
    }

    // Above the search, in the sidebar's own look. The list opens over the pages.
    &.is-in-sidebar {
        margin-bottom: 0.75rem;
        // phones get the one in the navbar
        @media screen and (max-width: 1023px) {
            display: none;
        }

        .version-menu-button {
            padding: 0.5rem 0.75rem;
            border: 1px solid var(--bulma-border, #dbdbdb);
            border-radius: 6px;
            background: var(--bulma-scheme-main, #fff);
            color: var(--bulma-text-strong, #2e333d);
            font-weight: 600;

            &:hover {
                border-color: var(--bulma-border-hover, #b5b5b5);
            }
            &:focus-visible {
                outline: 2px solid var(--bulma-primary, #7957d5);
                outline-offset: 2px;
            }
        }
        // for screen readers only: the place and the word "Buefy" say it to the eye
        .version-menu-prefix {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .version-menu-status {
            color: var(--bulma-text, #404654);
            font-size: 0.75rem;
            font-weight: 400;
        }
        .version-menu-popup {
            position: absolute;
            z-index: 30;
            top: calc(100% + 0.25rem);
            right: 0;
            left: 0;
            padding: 0.5rem 0;
            // an edge of its own, because in the dark themes it has nearly the page's color
            border: 1px solid var(--bulma-border, #dbdbdb);
            border-radius: 6px;
            background: var(--bulma-scheme-main, #fff);
            box-shadow: var(--bulma-shadow, 0 0.5em 1em -0.125em rgba(10, 10, 10, 0.1));
            color: var(--bulma-text-strong, #2e333d);
        }
        .version-menu-check {
            color: var(--bulma-primary, #7957d5);
        }
        .version-menu-note,
        .version-menu-meta {
            color: var(--bulma-text, #404654);
        }
    }

    // A row of the navbar's opened menu on phones, in the navbar's colors
    &.is-in-navbar {
        @media screen and (min-width: 1024px) {
            display: none;
        }
        // what Bulma gives the other rows of the navbar
        color: hsl(var(--bulma-navbar-h), var(--bulma-navbar-s), var(--bulma-navbar-item-color-l));

        .version-menu-button {
            padding: 0.5rem 0.75rem;
        }
        .version-menu-status::before {
            content: '· ';
        }
        .version-menu-popup {
            padding-bottom: 0.5rem;
        }
        &.version-menu .version-menu-list a {
            padding-left: 1.5rem;
        }
        &.version-menu .version-menu-more {
            padding-left: 3rem;
        }
        .version-menu-meta {
            padding-left: 3rem;
        }
        &.version-menu .has-divider {
            border-top-color: rgba(128, 128, 128, 0.35);
        }
    }
}
</style>
