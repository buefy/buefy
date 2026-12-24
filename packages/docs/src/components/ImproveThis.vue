<template>
    <div class="hero docs-improve-this">
        <div class="hero-body">
            <p>This page is <strong>open source</strong>. Noticed a typo or something's unclear?</p>
            <p>
                <a
                    :href="`https://github.com/buefy/buefy/blob/main/packages/docs/src/${githubPath}`"
                    target="_blank"
                    style="text-decoration: underline">
                    Improve this page on GitHub
                </a>
            </p>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
    props: {
        githubPath: String,
    },
})
</script>
