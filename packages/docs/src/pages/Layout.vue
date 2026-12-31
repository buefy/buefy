<template>
    <div>
        <div class="content">
            <h2 id="layout" class="subtitle">Layout</h2>
            <ul>
                <li>
                    <a href="https://bulma.io/documentation/layout/container/" target="_blank"
                        >Container</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/layout/hero/" target="_blank">Hero</a>
                </li>
                <li>
                    <a href="https://bulma.io/documentation/layout/section/" target="_blank"
                        >Section</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/layout/footer/" target="_blank"
                        >Footer</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/layout/level/" target="_blank">Level</a>
                </li>
                <li>
                    <a href="https://bulma.io/documentation/layout/media-object/" target="_blank"
                        >Media</a
                    >
                </li>
            </ul>

            <h2 id="grid" class="subtitle">Grid</h2>
            <ul>
                <li>
                    <a href="https://bulma.io/documentation/grid/" target="_blank">Grid system</a>
                </li>
                <li>
                    <a href="https://bulma.io/documentation/columns/" target="_blank"
                        >Column system</a
                    >
                </li>
            </ul>

            <h2 id="elements" class="subtitle">Elements</h2>
            <ul>
                <li>
                    <a href="https://bulma.io/documentation/elements/box/" target="_blank">Box</a>
                </li>
                <li>
                    <a href="https://bulma.io/documentation/elements/content/" target="_blank"
                        >Content</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/components/card/" target="_blank"
                        >Card</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/elements/image/" target="_blank"
                        >Image</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/components/panel/" target="_blank"
                        >Panel</a
                    >
                </li>
                <li>
                    <a href="https://bulma.io/documentation/elements/title/" target="_blank"
                        >Title</a
                    >
                </li>
            </ul>

            <p class="subtitle">
                And many more, refer to its
                <a href="https://bulma.io/documentation/" target="_blank">documentation</a>.
            </p>

            <h2 id="putting-it-all-together" class="subtitle">Putting it all together</h2>
            <p>
                A single page combining every layout element above — Container, Hero, Section,
                Footer, Level, Media, the Grid/Column system, Box, Content, Card, Image, Panel and
                Title. Open it on StackBlitz to explore the full source and edit it live.
            </p>
            <Example
                :level="3"
                :component="ExFullLayout"
                :code="ExFullLayoutCode"
                title="Full layout example" />
        </div>

        <Example :component="ExCard" :code="ExCardCode" title="A card" vertical>
            <p>
                Buefy has no card component, because Bulma's
                <a href="https://bulma.io/documentation/components/card/" target="_blank"
                    >classes</a
                >
                do it. Use Buefy's components inside them, and real buttons and links for what
                people can click.
            </p>
        </Example>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import Example from '@/components/Example.vue'
import { shallowFields } from '@/utils'

import ExFullLayout from './layout/examples/ExFullLayout.vue'
import ExFullLayoutCode from './layout/examples/ExFullLayout.vue?raw'

import ExCard from './layout/examples/ExCard.vue'
import ExCardCode from './layout/examples/ExCard.vue?raw'

export default defineComponent({
    components: { Example },
    data() {
        return {
            ...shallowFields({ ExFullLayout, ExCard }),
            ExFullLayoutCode,
            ExCardCode,
        }
    },
})
</script>
