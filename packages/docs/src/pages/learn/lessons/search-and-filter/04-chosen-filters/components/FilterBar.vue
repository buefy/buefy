<script setup lang="ts">
import { computed } from 'vue'
import { BAutocomplete, BDatepicker, BField, BInput } from 'buefy'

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
</script>

<template>
    <div>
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
    </div>
</template>
