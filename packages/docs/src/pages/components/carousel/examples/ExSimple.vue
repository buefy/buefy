<template>
    <b-carousel :autoplay="false">
        <b-carousel-item v-for="(carousel, i) in carousels" :key="i">
            <section :class="`hero is-medium is-${carousel.color}`">
                <div class="hero-body has-text-centered">
                    <p class="title">{{ carousel.text }}</p>
                </div>
            </section>
        </b-carousel-item>
    </b-carousel>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BCarousel, BCarouselItem } from 'buefy'

export default defineComponent({
    components: {
        BCarousel,
        BCarouselItem,
    },
    data() {
        return {
            carousels: [
                { text: 'Slide 1', color: 'primary' },
                { text: 'Slide 2', color: 'info' },
                { text: 'Slide 3', color: 'success' },
                { text: 'Slide 4', color: 'warning' },
                { text: 'Slide 5', color: 'danger' },
            ],
        }
    },
})
</script>
