<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
    BButton,
    BField,
    BNotification,
    BSelect,
    BTable,
    BTableColumn,
    BTag,
} from 'buefy'

interface Throwback {
    id: number
    title: string
    released: string
    rating: number
    summary: string
    maintainer: string
}

const url = 'https://buefy.org/api/v1/throwbacks.json'
const records = ref<Throwback[]>([])
const isLoading = ref(false)
const hasFailed = ref(false)
const perPage = ref(10)

async function load() {
    if (isLoading.value) return

    isLoading.value = true
    try {
        const response = await fetch(url)
        if (!response.ok) throw new Error('The server sent an error')
        const body = await response.json()
        records.value = body.results
        hasFailed.value = false
    } catch {
        hasFailed.value = true
    }
    isLoading.value = false
}

const heading = ref<HTMLElement>()

async function retry() {
    await load()
    if (!hasFailed.value) heading.value?.focus()
}

onMounted(load)

function ratingType(rating: number) {
    if (rating >= 9) return 'is-success'
    if (rating < 7) return 'is-warning'
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeZone: 'UTC',
})
</script>

<template>
    <section class="section">
        <h1 ref="heading" class="title" tabindex="-1">Throwbacks</h1>

        <b-field label="Rows on a page" label-for="per-page">
            <b-select id="per-page" v-model="perPage">
                <option :value="10">10</option>
                <option :value="20">20</option>
                <option :value="50">50</option>
            </b-select>
        </b-field>

        <b-notification v-if="hasFailed" type="is-danger" :closable="false">
            <p class="mb-3" role="alert">
                {{
                    isLoading
                        ? 'Trying again…'
                        : 'The throwbacks could not be loaded.'
                }}
            </p>
            <b-button :loading="isLoading" @click="retry">Try again</b-button>
        </b-notification>

        <b-table
            v-else
            :data="records"
            :loading="isLoading"
            :mobile-cards="false"
            :default-sort="['rating', 'desc']"
            paginated
            :per-page="perPage"
            aria-pagination-label="Pages of the table"
            aria-previous-label="Previous page"
            aria-next-label="Next page"
            aria-page-label="Page"
            detailed
            detail-key="id"
            :show-detail-icon="false">
            <b-table-column
                v-slot="{ row, toggleDetails, isActiveDetailRow }"
                label="Title">
                <b-button
                    size="is-small"
                    :icon-left="isActiveDetailRow(row) ? 'minus' : 'plus'"
                    :aria-label="`More about ${row.title}`"
                    :aria-expanded="isActiveDetailRow(row)"
                    @click="toggleDetails(row)" />
                {{ row.title }}
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="released"
                label="Released"
                sortable>
                {{ dateFormat.format(new Date(row.released)) }}
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="rating"
                label="Rating"
                numeric
                sortable>
                <b-tag :type="ratingType(row.rating)">{{ row.rating }}</b-tag>
            </b-table-column>

            <template #detail="{ row }">
                <p>{{ row.summary }}</p>
                <p>Maintained by {{ row.maintainer }}</p>
            </template>
            <template #empty>
                {{ isLoading ? 'Loading…' : 'There are no throwbacks.' }}
            </template>
        </b-table>
    </section>
</template>
