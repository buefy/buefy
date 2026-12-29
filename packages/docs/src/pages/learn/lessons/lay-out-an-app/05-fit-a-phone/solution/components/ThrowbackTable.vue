<script setup lang="ts">
import { BTable, BTableColumn } from 'buefy'
import { records } from '../data'
</script>

<template>
    <b-table :data="records">
        <b-table-column v-slot="{ row }" label="Title">
            {{ row.title }}
        </b-table-column>
        <b-table-column v-slot="{ row }" label="Year" numeric>
            {{ row.year }}
        </b-table-column>
        <b-table-column v-slot="{ row }" label="Rating" numeric>
            {{ row.rating }}
        </b-table-column>
        <b-table-column
            v-slot="{ row }"
            label="Maintainer"
            header-class="is-hidden-mobile"
            cell-class="is-hidden-mobile">
            {{ row.maintainer }}
        </b-table-column>
    </b-table>
</template>
