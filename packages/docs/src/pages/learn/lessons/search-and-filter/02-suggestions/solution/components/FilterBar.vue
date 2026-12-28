<script setup lang="ts">
import { computed } from 'vue'
import { BAutocomplete, BField, BInput } from 'buefy'

const search = defineModel<string>('search', { required: true })

const props = defineProps<{ maintainers: string[] }>()
const maintainer = defineModel<string>('maintainer', { required: true })
const suggestions = computed(() =>
    props.maintainers.filter((name) =>
        name.includes(maintainer.value.trim().toLowerCase()),
    ),
)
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
        </div>
    </div>
</template>
