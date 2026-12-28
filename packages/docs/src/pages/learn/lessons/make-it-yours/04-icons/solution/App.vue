<script setup lang="ts">
import { computed, ref } from 'vue'
import {
    BButton,
    BCheckbox,
    BField,
    BInput,
    BSelect,
    BTabItem,
    BTabs,
} from 'buefy'
import AppNavbar from './components/AppNavbar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'
import { records } from './data'
import './theme.css'

const list = ref(records)
const search = ref('')
const since = ref(1980)
const wantsNews = ref(true)

const found = computed(() =>
    list.value.filter(
        ({ title, year }) =>
            year >= since.value &&
            title.toLowerCase().includes(search.value.toLowerCase()),
    ),
)

function add() {
    const id = Date.now()
    const added = { id, title: 'My first page', year: 1999, rating: 8 }
    list.value = [added, ...list.value]
}

function clear() {
    search.value = ''
    since.value = 1980
}

function remove(id: number) {
    list.value = list.value.filter((record) => record.id !== id)
}
</script>

<template>
    <AppNavbar />
    <main class="section">
        <h1 class="title">All throwbacks</h1>
        <b-tabs>
            <b-tab-item label="List">
                <div class="is-flex is-flex-wrap-wrap is-gap-2 mb-4">
                    <b-field label="Search" class="mb-0">
                        <b-input
                            v-model="search"
                            type="search"
                            size="is-small"
                            rounded
                            icon="magnify" />
                    </b-field>
                    <b-field label="Since" class="mb-0">
                        <b-select v-model="since" size="is-small">
                            <option :value="1980">1980</option>
                            <option :value="1990">1990</option>
                            <option :value="1995">1995</option>
                        </b-select>
                    </b-field>
                    <div class="buttons is-align-self-flex-end">
                        <b-button
                            type="is-primary"
                            size="is-small"
                            icon-left="plus"
                            @click="add">
                            Add
                        </b-button>
                        <b-button
                            type="is-primary"
                            size="is-small"
                            outlined
                            @click="clear">
                            Clear
                        </b-button>
                    </div>
                </div>
                <p role="status">Throwbacks: {{ found.length }}</p>
                <ThrowbackTable :records="found" @delete="remove" />
            </b-tab-item>
            <b-tab-item label="Settings">
                <b-checkbox v-model="wantsNews">
                    Send me new throwbacks
                </b-checkbox>
            </b-tab-item>
        </b-tabs>
    </main>
</template>
