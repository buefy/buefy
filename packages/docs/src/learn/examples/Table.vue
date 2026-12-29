<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { BMessage, BTable, BTableColumn } from 'buefy'

interface Throwback {
    id: number
    title: string
    year: number
    rating: number
}

const throwbacks = ref<Throwback[]>([])
const isLoading = ref(true)
const hasFailed = ref(false)

onMounted(async () => {
    try {
        // Data to try things with, from the site of Buefy
        const response = await fetch('/api/v1/throwbacks.json')
        throwbacks.value = (await response.json()).results
    } catch {
        hasFailed.value = true
    }
    isLoading.value = false
})
</script>

<template>
    <section class="section">
        <b-message v-if="hasFailed" type="is-danger">
            The data could not load.
        </b-message>

        <b-table
            v-else
            :data="throwbacks"
            :loading="isLoading"
            paginated
            :per-page="5"
            default-sort="title">
            <b-table-column
                v-slot="{ row }"
                field="title"
                label="Title"
                sortable>
                {{ row.title }}
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="year"
                label="Year"
                sortable
                numeric>
                {{ row.year }}
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="rating"
                label="Rating"
                sortable
                numeric>
                {{ row.rating }}
            </b-table-column>
        </b-table>
    </section>
</template>
