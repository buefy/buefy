<script>
export default {
    data() {
        return { name: 'Tomasz Nowak', isOpen: false }
    },
    methods: {
        rename(name) {
            this.name = name
        },
    },
}
</script>

<template>
    <section class="section">
        <h1 class="title">Your profile</h1>

        <b-field label="Name" label-for="name">
            <b-input
                id="name"
                :model-value="name"
                @update:model-value="rename" />
        </b-field>
        <p class="block">Hello, {{ name }}!</p>

        <b-button type="is-primary" @click="isOpen = true">
            Show my card
        </b-button>

        <b-modal
            v-model="isOpen"
            aria-role="dialog"
            aria-label="Your card"
            aria-modal>
            <div class="box">
                <p class="title is-4">{{ name }}</p>
                <p class="subtitle is-6">Member of the chess club</p>
                <b-button @click="isOpen = false">Close</b-button>
            </div>
        </b-modal>
    </section>
</template>
