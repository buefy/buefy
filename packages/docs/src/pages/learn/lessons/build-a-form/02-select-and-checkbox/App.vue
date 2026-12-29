<script setup lang="ts">
import { reactive } from 'vue'
import { BField, BInput } from 'buefy'

const form = reactive({ name: '', email: '' })
</script>

<template>
    <section class="section">
        <h1 class="title">Newsletter</h1>

        <b-field label="Name" label-for="name">
            <b-input id="name" v-model="form.name" autocomplete="name" />
        </b-field>

        <b-field label="Email" label-for="email">
            <b-input id="email" v-model="form.email" autocomplete="email" />
        </b-field>

        <h2 class="subtitle mt-5">Form data</h2>
        <pre>{{ form }}</pre>
    </section>
</template>
