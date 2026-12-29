<template>
    <header class="docs-header">
        <nav class="breadcrumb" aria-label="breadcrumbs">
            <ul>
                <template v-for="(item, index) in breadcrumb">
                    <li
                        v-if="routes[item]"
                        :key="item"
                        :class="{ 'is-active': index === breadcrumb!.length - 1 }">
                        <router-link :to="routes[item].path">
                            {{ routes[item].breadTitle || routes[item].title }}
                        </router-link>
                    </li>
                </template>
            </ul>
        </nav>

        <div class="columns">
            <div class="column">
                <!-- eslint-disable-next-line vue/no-v-html -->
                <h1 class="title" v-html="title" />
                <!-- eslint-disable-next-line vue/no-v-html -->
                <p class="subtitle" v-html="subtitle" />
                <p v-if="lesson" class="docs-header-lesson">
                    Learn it in a lesson:
                    <router-link :to="{ name: lesson.page }">{{ lesson.title }}</router-link>
                </p>
            </div>
        </div>
    </header>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { lessons } from '@/data/learn'
import routes from '@/data/routes'

export default defineComponent({
    props: {
        breadcrumb: Array<string>,
        title: String,
        subtitle: String,
    },
    data() {
        return {
            routes,
        }
    },
    computed: {
        /** The first lesson that uses the component of this page. */
        lesson() {
            const page = routes[this.breadcrumb?.at(-1) ?? '']
            return lessons.find(({ components }) => components.includes(page))
        },
    },
})
</script>

<style scoped>
.docs-header-lesson a {
    color: var(--color-link-text);
    text-decoration: underline;
}
</style>
