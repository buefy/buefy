<template>
    <section>
        <b-rate custom-text="With MDI" aria-label="Rating"></b-rate>
        <b-rate
            icon-pack="fas"
            @change="success"
            custom-text="With Font Awesome"
            aria-label="Rating"></b-rate>
    </section>
</template>
<script lang="ts">
import { defineComponent } from 'vue'
import { BRate } from 'buefy'

export default defineComponent({
    components: {
        BRate,
    },
    methods: {
        success() {
            this.$buefy.toast.open({
                message: 'Thanks for your rating!',
                type: 'is-success',
            })
        },
    },
})
</script>
