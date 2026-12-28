<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import {
    BAutocomplete,
    BButton,
    BDatepicker,
    BField,
    BInput,
    BTag,
} from 'buefy'

const search = defineModel<string>('search', { required: true })

const props = defineProps<{ maintainers: string[] }>()
const maintainer = defineModel<string>('maintainer', { required: true })
const suggestions = computed(() =>
    props.maintainers.filter((name) =>
        name.includes(maintainer.value.trim().toLowerCase()),
    ),
)

const from = defineModel<Date | null>('from', { required: true })
const until = defineModel<Date | null>('until', { required: true })
const start = new Date(1990, 0, 31)
const example = `Such as ${start.toLocaleDateString()}`

const chosen = computed(() =>
    [
        {
            name: 'Title',
            text: search.value.trim(),
            clear: () => (search.value = ''),
        },
        {
            name: 'Maintainer',
            text: maintainer.value.trim(),
            clear: () => (maintainer.value = ''),
        },
        {
            name: 'From',
            text: from.value?.toLocaleDateString(),
            clear: () => (from.value = null),
        },
        {
            name: 'Until',
            text: until.value?.toLocaleDateString(),
            clear: () => (until.value = null),
        },
    ].filter(({ text }) => text),
)

const bar = ref<HTMLElement>()

async function remove(filters: { clear: () => void }[]) {
    filters.forEach(({ clear }) => clear())
    await nextTick()
    const cross = bar.value?.querySelector<HTMLElement>('.tag .delete')
    const next = cross ?? bar.value?.querySelector('input')
    next?.focus()
}
</script>

<template>
    <div ref="bar">
        <div class="columns">
            <b-field class="column" label="Title">
                <b-input v-model="search" type="search" icon="magnify" />
            </b-field>
            <b-field class="column" label="Maintainer">
                <b-autocomplete
                    v-model="maintainer"
                    :data="suggestions"
                    open-on-focus
                    clearable
                    icon="account" />
            </b-field>
            <b-field class="column" label="From">
                <b-datepicker
                    v-model="from"
                    editable
                    :focused-date="start"
                    :placeholder="example"
                    aria-previous-label="Previous month"
                    aria-next-label="Next month" />
            </b-field>
            <b-field class="column" label="Until">
                <b-datepicker
                    v-model="until"
                    editable
                    :focused-date="start"
                    :placeholder="example"
                    aria-previous-label="Previous month"
                    aria-next-label="Next month" />
            </b-field>
        </div>

        <div v-if="chosen.length" class="tags">
            <b-tag
                v-for="filter in chosen"
                :key="filter.name"
                size="is-medium"
                closable
                :aria-close-label="`Remove filter: ${filter.name}`"
                @close="remove([filter])">
                {{ filter.name }}: {{ filter.text }}
            </b-tag>
            <b-button class="mb-2" @click="remove(chosen)">Clear all</b-button>
        </div>
    </div>
</template>
