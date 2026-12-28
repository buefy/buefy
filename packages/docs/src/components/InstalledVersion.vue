<template>
    <p v-if="latest" class="installed-version">
        Installs {{ latest.version }}. These docs describe {{ described }}.
        <a :href="pageIn(latest, route.path, route.hash)">Docs of {{ latest.version }}</a>
    </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { pageIn, useVersions } from '@/composables/useVersions'

/**
 * For below `npm install buefy`, which installs npm's `latest`. The docs at the root are those of
 * `stable`, which can be older. Shows nothing when the two are the same, or without a list of
 * versions, as in the preview of a pull request.
 */
const route = useRoute()
const { manifest, current } = useVersions()

const latest = computed(() => {
    const release = manifest.value?.versions.find(({ tags }) => tags.includes('latest'))
    return current.value && release !== current.value ? release : undefined
})
// Between two releases, the docs of `main` go by a number such as `3.5.0-dev`, which npm lacks
const described = computed(() =>
    current.value?.version.replace(/^(.+)-dev$/, 'the next release, $1'),
)
</script>

<style lang="scss">
.installed-version {
    margin-top: 0.5rem;
    font-size: var(--text-sm);
    color: var(--color-text-muted);

    a {
        color: var(--color-link-text);
        text-decoration: underline;
    }
}
</style>
