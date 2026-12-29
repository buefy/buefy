<script setup lang="ts">
import { ref } from 'vue'
import { crew } from './data'
import type { Member } from './data'

const members = ref<Member[]>(crew)
</script>

<template>
    <header class="hero is-link is-small">
        <div class="hero-body">
            <h1 class="title">Radio Saltmarsh</h1>
            <p class="subtitle">On air since 2016, run by volunteers</p>
        </div>
    </header>

    <main class="section">
        <h2 class="title is-4">The crew</h2>
        <ul>
            <li v-for="member in members" :key="member.id">
                {{ member.name }}
            </li>
        </ul>
    </main>
</template>
