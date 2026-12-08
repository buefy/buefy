<template>
    <section>
        <p class="content"><b>Selected:</b> {{ selected }}</p>
        <b-field label="Find a tech throwback">
            <b-autocomplete
                :data="data"
                placeholder="e.g. web"
                field="title"
                :loading="isFetching"
                :check-infinite-scroll="true"
                @typing="getAsyncData"
                @select="(option: Throwback) => (selected = option)"
                @infinite-scroll="getMoreAsyncData">
                <template v-slot="props">
                    <div class="media">
                        <div class="media-left">
                            <b-icon icon="history" size="is-medium" />
                        </div>
                        <div class="media-content">
                            {{ props.option.title }}
                            <br />
                            <small>
                                {{ props.option.year }} · rated <b>{{ props.option.rating }}</b> ·
                                {{ props.option.maintainer }}
                            </small>
                        </div>
                    </div>
                </template>
                <template #footer>
                    <span v-show="page > totalPages" class="has-text-grey">
                        That's it! No more throwbacks found.
                    </span>
                </template>
            </b-autocomplete>
        </b-field>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import debounce from 'lodash/debounce'
import { BAutocomplete, BField, BIcon } from 'buefy'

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

interface SearchPage {
    results: Throwback[]
    totalPages: number
}

// Pretend backend: Buefy's public mock API (fictional sample data) is fetched
// once, then searched and paged locally with a short delay. Replace this with
// a request to your own API.
const API_URL = 'https://buefy.org/api/v1/throwbacks.json'
const PER_PAGE = 5
let throwbacks: Promise<Throwback[]> | undefined

function loadThrowbacks(): Promise<Throwback[]> {
    throwbacks ??= fetch(API_URL)
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
        })
        .then((body) => body.results as Throwback[])
        .catch((error) => {
            throwbacks = undefined // retry on the next search
            throw error
        })
    return throwbacks
}

async function searchThrowbacks(query: string, page: number): Promise<SearchPage> {
    const all = await loadThrowbacks()
    await new Promise((resolve) => setTimeout(resolve, 400))
    const term = query.toLowerCase()
    const matches = all.filter((item) => item.title.toLowerCase().includes(term))
    return {
        results: matches.slice((page - 1) * PER_PAGE, page * PER_PAGE),
        totalPages: Math.ceil(matches.length / PER_PAGE),
    }
}

const ExInfiniteScroll = defineComponent({
    components: {
        BAutocomplete,
        BField,
        BIcon,
    },
    data() {
        return {
            data: [] as Throwback[],
            selected: null as Throwback | null,
            isFetching: false,
            name: '',
            page: 1,
            totalPages: 1,
        }
    },
    methods: {
        // You have to install and import debounce to use it,
        // it's not mandatory though.
        getAsyncData: debounce(function (name: string) {
            // @ts-expect-error debounce obscures `this` type but passes it through
            const self = this as InstanceType<typeof ExInfiniteScroll>
            // String update
            if (self.name !== name) {
                self.name = name
                self.data = []
                self.page = 1
                self.totalPages = 1
            }
            // String cleared
            if (!name.length) {
                self.data = []
                self.page = 1
                self.totalPages = 1
                return
            }
            // Reached last page
            if (self.page > self.totalPages) {
                return
            }
            self.isFetching = true
            searchThrowbacks(name, self.page)
                .then(({ results, totalPages }) => {
                    self.data.push(...results)
                    self.page++
                    self.totalPages = totalPages
                })
                .catch((error) => {
                    throw error
                })
                .finally(() => {
                    self.isFetching = false
                })
        }, 500),
        getMoreAsyncData: debounce(function () {
            // @ts-expect-error - debounce obscures `this` type but passes it through
            const self = this as InstanceType<typeof ExInfiniteScroll>
            self.getAsyncData(self.name)
        }, 250),
    },
})
export default ExInfiniteScroll
</script>
