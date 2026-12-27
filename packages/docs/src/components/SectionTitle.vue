<template>
    <component :is="`h${level}`" :id="id" :aria-labelledby="`${id}-title`">
        <router-link
            :id="`${id}-link`"
            :to="`#${id}`"
            aria-label="Link to"
            :aria-labelledby="`${id}-link ${id}-title`">
            #
        </router-link>
        <span :id="`${id}-title`"><slot /></span>
    </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

/**
 * Heading of a section that can be linked to. Set the size with Bulma's classes, such as
 * `class="title is-4"`: `level` is only the place in the outline of the page.
 *
 * The `aria-labelledby` keeps the label of the link out of the name of the heading.
 */
export default defineComponent({
    name: 'SectionTitle',
    props: {
        /** Part of public links to the page, so don't change it when the text changes. */
        id: { type: String, required: true },
        level: { type: Number, default: 2 },
    },
})
</script>
