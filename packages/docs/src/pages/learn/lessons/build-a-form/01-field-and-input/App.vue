<script setup lang="ts">
import { reactive } from 'vue'

const form = reactive({ name: '', email: '' })
</script>

<template>
    <section class="section">
        <h1 class="title">Newsletter</h1>

        <div>
            <label for="name">Name</label>
            <input id="name" v-model="form.name" autocomplete="name" />
        </div>

        <div>
            <label for="email">Email</label>
            <input id="email" v-model="form.email" autocomplete="email" />
        </div>

        <h2 class="subtitle mt-5">Form data</h2>
        <pre>{{ form }}</pre>
    </section>
</template>
