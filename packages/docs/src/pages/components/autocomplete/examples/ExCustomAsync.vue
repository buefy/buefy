<template>
    <section>
        <p class="content"><b>Selected:</b> {{ selected }}</p>
        <b-field label="Find a tech throwback">
            <b-autocomplete
                :data="data"
                placeholder="e.g. floppy"
                field="title"
                :loading="isFetching"
                @typing="getAsyncData"
                @select="(option: Throwback) => (selected = option)">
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

// Pretend backend: Buefy's public mock API (fictional sample data) is fetched
// once, then searched locally with a short delay. Replace this with a request
// to your own API.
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
            throwbacks = undefined // retry on the next search
            throw error
        })
    return throwbacks
}

async function searchThrowbacks(query: string): Promise<Throwback[]> {
    const all = await loadThrowbacks()
    await new Promise((resolve) => setTimeout(resolve, 400))
    const term = query.toLowerCase()
    return all.filter((item) => item.title.toLowerCase().includes(term))
}

const ExCustomAsync = defineComponent({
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
        }
    },
    methods: {
        // You have to install and import debounce to use it,
        // it's not mandatory though.
        getAsyncData: debounce(function (name: string) {
            // @ts-expect-error debounce obscures `this` type but passes it through
            const self: InstanceType<typeof ExCustomAsync> = this
            if (!name.length) {
                self.data = []
                return
            }
            self.isFetching = true
            searchThrowbacks(name)
                .then((results) => {
                    self.data = results
                })
                .catch((error) => {
                    self.data = []
                    throw error
                })
                .finally(() => {
                    self.isFetching = false
                })
        }, 500),
    },
})
export default ExCustomAsync
</script>
