<template>
    <section class="component-browser-section">
        <div class="container">
            <h2 class="section-title has-text-centered">40+ Components</h2>
            <p class="section-sub has-text-centered">
                Everything you need to build modern Vue 3 apps
            </p>
            <div class="component-browser">
                <div v-for="group in componentGroups" :key="group.label" class="category-row">
                    <div class="category-label">
                        {{ group.label }}
                    </div>
                    <div class="chip-row">
                        <router-link
                            v-for="component in group.components"
                            :key="component.path"
                            :to="component.path"
                            class="component-chip">
                            {{ component.title }}
                        </router-link>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import componentGroups from '@/data/componentGroups'

export default defineComponent({
    name: 'HomeComponentBrowser',
    data() {
        return {
            componentGroups,
        }
    },
})
</script>
