<template>
    <b-table
        :data="rows"
        v-model:selected="selected"
        v-model:checked-rows="checkedRows"
        checkable
        hoverable>
        <template v-if="kind === 'loop'">
            <b-table-column
                v-for="column in columns"
                :key="column"
                :label="column"
                :field="column"
                :sortable="column === 'amount'"
                :searchable="column === 'city'"
                v-slot="{ row }">
                {{ column === 'id' ? count(row) : row[column] }}
            </b-table-column>
        </template>
        <template v-else>
            <b-table-column label="id" field="id" v-slot="{ row }">{{ count(row) }}</b-table-column>
            <b-table-column label="name" field="name" v-slot="{ row }">
                {{ row.name }}
            </b-table-column>
            <b-table-column label="city" field="city" searchable v-slot="{ row }">
                {{ row.city }}
            </b-table-column>
            <b-table-column label="amount" field="amount" sortable numeric v-slot="{ row }">
                {{ row.amount }}
            </b-table-column>
            <b-table-column label="date" field="date" v-slot="{ row }">
                {{ row.date }}
            </b-table-column>
            <b-table-column label="state" field="state" v-slot="{ row }">
                <b-tag v-if="kind === 'component'" type="is-info">{{ row.state }}</b-tag>
                <template v-else>{{ row.state }}</template>
            </b-table-column>
        </template>
    </b-table>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { BTable, BTableColumn, BTag } from '../../src'
import { createRows, rendered, type Row } from './data'

/** A table like in an app. `loop` makes the columns with `v-for`. */
export default defineComponent({
    components: { BTable, BTableColumn, BTag },
    props: {
        size: { type: Number, required: true },
        kind: { type: String, required: true },
    },
    data() {
        return {
            rows: createRows(this.size),
            columns: ['id', 'name', 'city', 'amount', 'date', 'state'],
            selected: undefined as Row | undefined,
            checkedRows: [] as Row[],
        }
    },
    methods: {
        count(row: Row) {
            rendered.rows.add(row.id)
            return row.id
        },
        moveFirstRow() {
            this.rows.push(this.rows.shift()!)
        },
    },
})
</script>
