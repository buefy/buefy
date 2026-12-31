<template>
    <section>
        <article class="card">
            <header class="card-header">
                <h3 class="card-header-title">Lake house</h3>
                <button
                    type="button"
                    class="card-header-icon"
                    :aria-pressed="saved"
                    aria-label="Save to favorites"
                    @click="saved = !saved">
                    <b-icon :icon="saved ? 'heart' : 'heart-outline'" />
                </button>
            </header>
            <div class="card-image">
                <b-image
                    src="https://picsum.photos/id/28/600/400"
                    alt="A stream in a green forest"
                    ratio="3by2" />
            </div>
            <div class="card-content">
                <p>Two rooms and a garden, five minutes from the water.</p>
            </div>
            <footer class="card-footer">
                <button type="button" class="card-footer-item" @click="status = 'Booked'">
                    Book<span class="is-sr-only"> Lake house</span>
                </button>
                <a class="card-footer-item" href="https://bulma.io/documentation/components/card/">
                    About cards
                </a>
            </footer>
        </article>
        <p role="status">{{ status }}</p>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BIcon, BImage } from 'buefy'

const saved = ref(false)
const status = ref('')
</script>

<style scoped>
.card {
    max-width: 24rem;
}

/* Looks like the link next to it */
.card-footer button {
    color: var(--bulma-link-text);
}
</style>
