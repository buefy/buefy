<template>
    <aside v-if="message" class="version-banner" :class="kind" aria-label="Docs version">
        <div class="container">
            <b-icon
                :icon="kind === 'is-next' ? 'flask-outline' : 'history'"
                size="is-small"
                aria-hidden="true" />
            <p>
                {{ message }}
                <a :href="href">{{ action }}</a>
            </p>
        </div>
    </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { BIcon } from 'buefy'

import { BASE, pageIn, useVersions } from '@/composables/useVersions'

const route = useRoute()
const { manifest, current, stable } = useVersions()

// Known without the list of versions, so the page doesn't move down when the list arrives
const isNext = BASE === '/next/'
// The versions are listed newest first. A release newer than the stable one needs no warning.
const isOld = computed(() => {
    if (!manifest.value || !current.value || !stable.value) return false
    const { versions } = manifest.value
    return versions.indexOf(current.value) > versions.indexOf(stable.value)
})
const kind = isNext ? 'is-next' : 'is-old'
const hasPage = computed(() => !!stable.value?.pages.includes(route.path))

const message = computed(() => {
    if (isNext) return 'These docs follow the next release. Parts of it are not on npm yet.'
    if (!isOld.value) return ''
    return `These are the docs of Buefy ${current.value!.id}. The stable release is ${stable.value!.version}.`
})
const action = computed(() => {
    if (!stable.value) return 'Go to the stable release'
    const name = stable.value.version
    return hasPage.value ? `See this page for ${name}` : `Go to the docs of ${name}`
})
const href = computed(() => (stable.value ? pageIn(stable.value, route.path, route.hash) : '/'))
</script>

<style lang="scss">
.version-banner {
    // Bulma's soft and bold swap in the dark themes, also when the theme follows the system
    background: var(--bulma-warning-soft, #fff6d1);
    color: var(--bulma-warning-bold, #4d3b00);
    font-size: 0.875rem;

    &.is-next {
        background: var(--bulma-info-soft, #dbeeff);
        color: var(--bulma-info-bold, #00315c);
    }
    > .container {
        display: flex;
        align-items: flex-start;
        gap: 0.5rem;
        padding: 0.5rem 0.75rem;
    }
    .icon {
        flex: none;
        margin-top: 0.125rem;
    }
    // Lines up with the navbar's logo
    @media screen and (min-width: 1024px) {
        > .container {
            padding-inline: 0;
        }
    }
    a {
        margin-left: 0.25rem;
        white-space: nowrap;
        color: inherit;
        font-weight: 700;
        text-decoration: underline;
    }
    a:focus-visible {
        outline: 2px solid currentColor;
        outline-offset: 2px;
    }
}
</style>
