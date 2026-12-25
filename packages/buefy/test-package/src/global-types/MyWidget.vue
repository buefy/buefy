<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
    props: {
        count: Number,
    },
})
</script>

<template>
    <div>{{ count }}</div>
</template>
