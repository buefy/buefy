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
                <PlaygroundButton v-if="runsInPlayground" :code="code" :title="title" />
                <StackBlitzEdit :code="code" :title="title" />
            </div>
            <ExampleStage :title="title">
                <component :is="component" v-if="isReady" />
            </ExampleStage>
            <CodeView :code="code" bordered codepen />
        </div>
        <hr class="is-medium" />
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { useTurn } from '@/composables/useTurn'
import type { MarkedExample } from '@/examples/playgroundPlugin'
import { slugify } from '@/utils/slug'
import PlaygroundButton from './PlaygroundButton.vue'
import StackBlitzEdit from './StackBlitzEdit.vue'
// import CodepenEdit from './CodepenEdit.vue'
import CodeView from './CodeView.vue'
import ExampleStage from './ExampleStage.vue'
import SectionTitle from './SectionTitle.vue'

export default defineComponent({
    // eslint-disable-next-line vue/multi-word-component-names
    name: 'Example',
    components: {
        CodeView,
        ExampleStage,
        PlaygroundButton,
        SectionTitle,
        StackBlitzEdit,
    },
    props: {
        component: [Object, Function],
        code: String,
        title: String,
        /** Level of the heading. Set 3 when the example is inside a section with a heading. */
        level: { type: Number, default: 2 },
        vertical: Boolean,
    },
    setup() {
        return { isReady: useTurn() }
    },
    computed: {
        /** The build has read the code, see `playgroundPlugin.ts`. */
        runsInPlayground() {
            return !!(this.component as MarkedExample | undefined)?.runsInPlayground
        },
        slugifiedTitle() {
            return slugify(this.title ?? '')
        },
    },
})
</script>
