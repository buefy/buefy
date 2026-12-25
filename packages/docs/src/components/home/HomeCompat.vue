<template>
    <section class="compat-section">
        <div class="container">
            <div class="compat-callout">
                <b-icon icon="alert-circle-outline" class="callout-icon" />
                <div>
                    <strong>Vue 3 only.</strong>
                    Buefy v1 and later require Vue 3. Vue 2 support ended with v0.x and will not
                    receive further updates. To upgrade an app, read
                    <router-link to="/documentation/migration" class="is-in-text"
                        >Migrating from Vue 2</router-link
                    >.
                    <a href="https://v2.buefy.org" target="_blank" rel="noopener"
                        >View Vue 2 docs&nbsp;→</a
                    >
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BIcon } from 'buefy'

export default defineComponent({
    name: 'HomeCompat',
    components: { BIcon },
})
</script>
