<template>
    <div class="hero docs-improve-this">
        <div class="hero-body">
            <p>This page is <strong>open source</strong>. Noticed a typo or something's unclear?</p>
            <p>
                <a
                    :href="`https://github.com/buefy/buefy/blob/main/packages/docs/src/${githubPath}`"
                    target="_blank">
                    Improve this page on GitHub
                </a>
            </p>
            <p>
                <a :href="reportUrl" target="_blank"> Report a problem with this page </a>
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { BASE } from '@/composables/useVersions'

defineProps<{ githubPath?: string }>()

const route = useRoute()

/** A new issue on GitHub that already says which page, in the docs of which version, it is about. */
const reportUrl = computed(() => {
    const page = `https://buefy.org${BASE.replace(/\/$/, '')}${route.path}`
    const query = new URLSearchParams({
        title: `Docs: ${route.path}`,
        body: `Page: ${page}\n\nWhat is wrong or unclear?\n\n`,
    })
    return `https://github.com/buefy/buefy/issues/new?${query}`
})
</script>

<style scoped>
a {
    text-decoration: underline;
}
</style>
