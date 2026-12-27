<template>
    <section class="component-browser-section">
        <div class="container">
            <h2 class="section-title has-text-centered">40+ Components</h2>
            <p class="section-sub has-text-centered">
                Everything you need to build modern Vue 3 apps
            </p>
            <ComponentList />
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import ComponentList from '@/components/ComponentList.vue'

export default defineComponent({
    name: 'HomeComponentBrowser',
    components: { ComponentList },
})
</script>
