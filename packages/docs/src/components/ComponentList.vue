<template>
    <div class="component-browser">
        <div v-for="group in componentGroups" :key="group.label" class="category-row">
            <h3 class="category-label">{{ group.label }}</h3>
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
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import componentGroups from '@/data/componentGroups'

/** Links to all components, in the groups of the sidebar. Needs an `h2` above it. */
export default defineComponent({
    name: 'ComponentList',
    data() {
        return {
            componentGroups,
        }
    },
})
</script>
