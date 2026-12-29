<script setup lang="ts">
import { computed, ref } from 'vue'

import FilterBar from './components/FilterBar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'
import { throwbacks } from './data'

const search = ref('')
const maintainer = ref('')
const maintainers = [...new Set(throwbacks.map((row) => row.maintainer))].sort()

const from = ref<Date | null>(null)
const until = ref<Date | null>(null)

// As in the data: 1990-01-31. The first month is 0.
const asText = (date: Date) =>
    [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-')

const contains = (text: string, part: string) =>
    text.toLowerCase().includes(part.trim().toLowerCase())

const found = computed(() =>
    throwbacks.filter(
        (row) =>
            contains(row.title, search.value) &&
            contains(row.maintainer, maintainer.value) &&
            (!from.value || row.released >= asText(from.value)) &&
            (!until.value || row.released <= asText(until.value)),
    ),
)
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <filter-bar
            v-model:search="search"
            v-model:maintainer="maintainer"
            v-model:from="from"
            v-model:until="until"
            :maintainers="maintainers" />

        <p class="my-4" role="status">
            {{ found.length }} of {{ throwbacks.length }} throwbacks
        </p>

        <throwback-table :records="found" />
    </section>
</template>
