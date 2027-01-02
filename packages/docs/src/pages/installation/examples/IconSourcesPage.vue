<template>
    <div>
        <b-field label="Password">
            <b-input type="password" model-value="secret" password-reveal />
        </b-field>
        <b-field label="Number" type="is-success" message="The check comes from the field">
            <b-numberinput :model-value="3" />
        </b-field>
        <b-pagination :total="60" :model-value="2" :per-page="10" order="is-centered" />
        <b-table :data="rows" default-sort="name" detailed class="mt-4">
            <b-table-column field="name" label="Name" sortable v-slot="{ row }">
                {{ row.name }}
            </b-table-column>
            <b-table-column field="stars" label="Stars" sortable numeric v-slot="{ row }">
                {{ row.stars }}
            </b-table-column>
        </b-table>
        <b-rate :model-value="3.5" aria-label="Rating" class="mt-4" />
        <b-button icon-left="home" class="mt-4">An icon of the app</b-button>
    </div>
</template>

<script setup lang="ts">
import {
    BButton,
    BField,
    BInput,
    BNumberinput,
    BPagination,
    BRate,
    BTable,
    BTableColumn,
} from 'buefy'

const rows = [
    { name: 'Bulma', stars: 50 },
    { name: 'Buefy', stars: 10 },
]
</script>
