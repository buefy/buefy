<template>
    <section class="example-section">
        <SectionTitle v-if="title" :id="slugifiedTitle" :level="level" class="title is-4">
            {{ title }}
        </SectionTitle>
        <!-- Keeps the space above the example -->
        <div v-else class="title is-4" />
        <div class="content">
            <slot />
        </div>

        <div v-if="code && component" class="example" :class="{ 'is-vertical': vertical }">
            <div class="button-container">
                <StackBlitzEdit :code="code" :title="title" />
            </div>
            <div class="example-component" :class="{ 'is-paddingless': paddingless }">
                <component :is="component" />
            </div>
            <CodeView :code="code" bordered codepen />
        </div>
        <hr class="is-medium" />
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import StackBlitzEdit from './StackBlitzEdit.vue'
// import CodepenEdit from './CodepenEdit.vue'
import CodeView from './CodeView.vue'
import SectionTitle from './SectionTitle.vue'

export default defineComponent({
    // eslint-disable-next-line vue/multi-word-component-names
    name: 'Example',
    components: {
        CodeView,
        SectionTitle,
        StackBlitzEdit,
    },
    props: {
        component: [Object, Function],
        code: String,
        title: String,
        /** Level of the heading. Set 3 when the example is inside a section with a heading. */
        level: { type: Number, default: 2 },
        paddingless: Boolean,
        vertical: Boolean,
    },
    computed: {
        slugifiedTitle() {
            if (!this.title) return ''
            return this.title
                .toLowerCase()
                .replace(/\s+/g, '-') // Replace spaces with -
                .replace(/[^\w-]+/g, '') // Remove all non-word chars
                .replace(/--+/g, '-') // Replace multiple - with single -
                .replace(/^-+/, '') // Trim - from start of text
                .replace(/-+$/, '') // Trim - from end of text
        },
    },
})
</script>
