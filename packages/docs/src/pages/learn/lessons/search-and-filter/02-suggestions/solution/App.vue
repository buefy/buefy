<script setup lang="ts">
import { computed, ref } from 'vue'

import FilterBar from './components/FilterBar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'
import { throwbacks } from './data'

const search = ref('')
const maintainer = ref('')
const maintainers = [...new Set(throwbacks.map((row) => row.maintainer))].sort()

const contains = (text: string, part: string) =>
    text.toLowerCase().includes(part.trim().toLowerCase())

const found = computed(() =>
    throwbacks.filter(
        (row) =>
            contains(row.title, search.value) &&
            contains(row.maintainer, maintainer.value),
    ),
)
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <filter-bar
            v-model:search="search"
            v-model:maintainer="maintainer"
            :maintainers="maintainers" />

        <p class="my-4" role="status">
            {{ found.length }} of {{ throwbacks.length }} throwbacks
        </p>

        <throwback-table :records="found" />
    </section>
</template>
