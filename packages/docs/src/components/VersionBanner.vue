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

import { pageIn, useVersions } from '@/composables/useVersions'

const route = useRoute()
const { current, latest } = useVersions()

const isNext = computed(() => current.value?.id === 'next')
const isOld = computed(() => !!current.value && !!latest.value && current.value !== latest.value)
const kind = computed(() => (isNext.value ? 'is-next' : 'is-old'))
const hasPage = computed(() => !!latest.value?.pages.includes(route.path))

const message = computed(() => {
    if (!isOld.value) return ''
    if (isNext.value) return 'These docs follow the next release. Parts of it are not on npm yet.'
    return `These are the docs of Buefy ${current.value!.id}. The latest release is ${latest.value!.version}.`
})
const action = computed(() => {
    const name = latest.value?.version
    return hasPage.value ? `See this page for ${name}` : `Go to the docs of ${name}`
})
const href = computed(() => (latest.value ? pageIn(latest.value, route.path, route.hash) : '/'))
</script>

<style lang="scss">
.version-banner {
    background: var(--bulma-warning-90, #fff6d1);
    color: var(--bulma-warning-20, #4d3b00);
    font-size: 0.875rem;

    &.is-next {
        background: var(--bulma-info-90, #dbeeff);
        color: var(--bulma-info-20, #00315c);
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
