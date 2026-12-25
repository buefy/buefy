<script lang="ts">
import { defineComponent } from 'vue'
import 'buefy'

export default defineComponent({
    methods: {
        go() {
            this.$router.push('/')
            this.$buefy.toast.open('Saved')
        },
    },
})
</script>

<template>
    <b-button :rounded="'nope'">Bad Buefy prop</b-button>
    <my-widget :count="'nope'" />
</template>
