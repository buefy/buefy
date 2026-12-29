<script>
export default {
    props: { name: String },
    emits: ['close'],
    methods: {
        close() {
            this.$emit('close')
        },
    },
}
</script>

<template>
    <div class="box">
        <p class="title is-4">{{ name }}</p>
        <p class="subtitle is-6">Member of the chess club</p>
        <b-button @click="close">Close</b-button>
    </div>
</template>
