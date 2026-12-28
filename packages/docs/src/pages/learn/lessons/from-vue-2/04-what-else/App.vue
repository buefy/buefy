<script>
import MemberCard from './components/MemberCard.vue'

export default {
    data() {
        return { name: 'Tomasz Nowak' }
    },
    methods: {
        showCard() {
            this.$buefy.modal.open({
                parent: this,
                component: MemberCard,
                props: { name: this.name },
                ariaRole: 'dialog',
                ariaLabel: 'Your card',
                ariaModal: true,
            })
        },
    },
}
</script>

<template>
    <section class="section">
        <h1 class="title">Your profile</h1>

        <b-field label-for="name">
            <template slot="label"> Name <b-tag>on your card</b-tag> </template>
            <b-input id="name" v-model="name" />
        </b-field>

        <b-button type="is-primary" @click="showCard"> Show my card </b-button>
    </section>
</template>
