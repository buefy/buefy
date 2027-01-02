<template>
    <div class="learn-page">
        <SkipLink />
        <VersionBanner />
        <SiteAnnouncement v-if="!isLesson" class="is-hidden-touch" />
        <TheNavbar />

        <main id="main-content" tabindex="-1">
            <!-- A lesson starts afresh, although all of them are the same component -->
            <router-view :key="$route.path" />
        </main>

        <TheFooter />
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { SiteAnnouncement, SkipLink, TheFooter, TheNavbar, VersionBanner } from '@/learn/docs'

// For pages that need the whole width. They have no sidebar, and write their own title.

const route = useRoute()

/** Readers of a lesson are in the middle of a task, and the announcement is on all other pages. */
const isLesson = computed(() => /^learn\/.+\//.test(String(route.name)))
</script>

<style scoped>
/* The ghost buttons and the check boxes show no focus of their own */
.learn-page :deep(.button:focus-visible),
.learn-page :deep(.b-checkbox :focus-visible + .check) {
    outline: 2px solid var(--color-link-text);
    outline-offset: 2px;
}
</style>
