<template>
    <section>
        <b-table
            :data="data"
            :loading="loading"
            paginated
            backend-pagination
            :total="total"
            :per-page="perPage"
            @page-change="onPageChange"
            aria-pagination-label="Async table pagination"
            aria-next-label="Next page"
            aria-previous-label="Previous page"
            aria-page-label="Page"
            aria-current-label="Current page"
            backend-sorting
            :default-sort-direction="defaultSortOrder"
            :default-sort="[...(sortField ? [sortField] : []), sortOrder]"
            @sort="onSort">
            <b-table-column field="title" label="Title" sortable v-slot="props">
                {{ props.row.title }}
            </b-table-column>

            <b-table-column field="rating" label="Rating" numeric sortable v-slot="props">
                <span class="tag" :class="type(props.row.rating)">
                    {{ props.row.rating }}
                </span>
            </b-table-column>

            <b-table-column field="votes" label="Votes" numeric sortable v-slot="props">
                {{ props.row.votes }}
            </b-table-column>

            <b-table-column field="released" label="Released" sortable centered v-slot="props">
                {{ new Date(props.row.released).toLocaleDateString() }}
            </b-table-column>

            <b-table-column label="Summary" width="500" v-slot="props">
                {{ truncate(props.row.summary, 80) }}
            </b-table-column>
        </b-table>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BTable, BTableColumn } from 'buefy'

export interface Throwback {
    id: number
    title: string
    year: number
    released: string
    rating: number
    votes: number
    summary: string
    maintainer: string
}

type SortField = 'title' | 'rating' | 'votes' | 'released'

interface PageRequest {
    sortField?: string
    sortOrder: string
    page: number
    perPage: number
}

// Pretend backend: Buefy's public mock API (fictional sample data) is fetched
// once, then sorted and paginated locally with a short delay, like a server
// would. Replace this with a request to your own API.
const API_URL = 'https://buefy.org/api/v1/throwbacks.json'
let throwbacks: Promise<Throwback[]> | undefined

function loadThrowbacks(): Promise<Throwback[]> {
    throwbacks ??= fetch(API_URL)
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
        })
        .then((body) => body.results as Throwback[])
        .catch((error) => {
            throwbacks = undefined // retry on the next request
            throw error
        })
    return throwbacks
}

async function fetchThrowbackPage({ sortField, sortOrder, page, perPage }: PageRequest) {
    const all = await loadThrowbacks()
    await new Promise((resolve) => setTimeout(resolve, 400))
    const rows = [...all]
    if (sortField) {
        const field = sortField as SortField
        const direction = sortOrder === 'desc' ? -1 : 1
        rows.sort((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0) * direction)
    }
    return {
        results: rows.slice((page - 1) * perPage, page * perPage),
        totalResults: rows.length,
    }
}

export default defineComponent({
    components: {
        BTable,
        BTableColumn,
    },
    data() {
        return {
            data: [] as Throwback[],
            total: 0,
            loading: false,
            sortField: 'votes' as string | undefined,
            sortOrder: 'desc',
            defaultSortOrder: 'desc',
            page: 1,
            perPage: 10,
        }
    },
    methods: {
        /*
         * Load async data
         */
        loadAsyncData() {
            this.loading = true
            fetchThrowbackPage({
                sortField: this.sortField,
                sortOrder: this.sortOrder,
                page: this.page,
                perPage: this.perPage,
            })
                .then(({ results, totalResults }) => {
                    this.data = results
                    this.total = totalResults
                })
                .catch((error) => {
                    this.data = []
                    this.total = 0
                    throw error
                })
                .finally(() => {
                    this.loading = false
                })
        },
        /*
         * Handle page-change event
         */
        onPageChange(page: string | number) {
            this.page = +page
            this.loadAsyncData()
        },
        /*
         * Handle sort event
         */
        onSort(field: string | undefined, order: 'asc' | 'desc') {
            this.sortField = field
            this.sortOrder = order
            this.loadAsyncData()
        },
        /*
         * Type style in relation to the value
         */
        type(value: number) {
            const number = parseFloat(value + '')
            if (number < 6) {
                return 'is-danger'
            } else if (number >= 6 && number < 8) {
                return 'is-warning'
            } else if (number >= 8) {
                return 'is-success'
            }
        },
        // filter is no longer supported on Vue 3
        truncate(value: string, length: number) {
            return value.length > length ? value.substr(0, length) + '...' : value
        },
    },
    mounted() {
        this.loadAsyncData()
    },
})
</script>
