<script setup lang="ts">
import { BTable, BTableColumn } from 'buefy'
import { records } from './data'
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <b-table :data="records" :mobile-cards="false">
            <b-table-column v-slot="{ row }" label="Title">
                {{ row.title }}
            </b-table-column>
            <b-table-column v-slot="{ row }" label="Year" numeric>
                {{ row.year }}
            </b-table-column>
            <b-table-column v-slot="{ row }" label="Rating" numeric>
                {{ row.rating }}
            </b-table-column>
        </b-table>
    </section>
</template>
