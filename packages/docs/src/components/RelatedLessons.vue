<template>
    <section v-if="lessons.length" class="related-lessons">
        <SectionTitle id="related-lessons" class="title is-4">
            Lessons that use {{ routes[page].title }}
        </SectionTitle>
        <ul aria-labelledby="related-lessons-title">
            <li v-for="{ id, title, page: name, track, minutes } in lessons" :key="id">
                <router-link :to="{ name }">{{ title }}</router-link>
                <span>{{ track.title }}, {{ minutes }} minutes</span>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import SectionTitle from '@/components/SectionTitle.vue'
import { lessonsWith } from '@/data/learn'
import routes from '@/data/routes'

/** The end of a component page. Shows nothing for a component that no lesson uses. */
const props = defineProps<{
    /** Name of the page's route, such as `documentation/table`. */
    page: string
}>()

const lessons = computed(() => lessonsWith(props.page).slice(0, 3))
</script>
