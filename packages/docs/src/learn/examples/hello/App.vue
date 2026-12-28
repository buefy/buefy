<script setup lang="ts">
import { ref } from 'vue'
import { BField, BInput } from 'buefy'
import GreetButton from './components/GreetButton.vue'

const name = ref('Ada')
</script>

<template>
    <section class="section">
        <h1 class="title">Hello, {{ name || 'you' }}</h1>

        <b-field label="Your name" label-for="name">
            <b-input id="name" v-model="name" icon="account" />
        </b-field>

        <GreetButton :name="name" />
    </section>
</template>
