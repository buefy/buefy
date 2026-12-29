<script setup lang="ts">
import { ref } from 'vue'
import { BTable, BTableColumn, BTag } from 'buefy'
import { crew } from './data'
import type { Member } from './data'

const members = ref<Member[]>(crew)

const roleTypes: Record<string, string> = {
    Host: 'is-info',
    Producer: 'is-success',
    Engineer: 'is-warning',
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeZone: 'UTC',
})
</script>

<template>
    <header class="hero is-link is-small">
        <div class="hero-body">
            <h1 class="title">Radio Saltmarsh</h1>
            <p class="subtitle">On air since 2016, run by volunteers</p>
        </div>
    </header>

    <main class="section">
        <h2 class="title is-4">The crew</h2>
        <b-table :data="members" default-sort="joined">
            <b-table-column v-slot="{ row }" field="name" label="Name" sortable>
                <div>
                    <strong>{{ row.name }}</strong>
                    <br />
                    {{ row.email }}
                </div>
            </b-table-column>
            <b-table-column v-slot="{ row }" field="role" label="Role">
                <b-tag :type="roleTypes[row.role]">{{ row.role }}</b-tag>
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="joined"
                label="Joined"
                sortable>
                {{ dateFormat.format(new Date(row.joined)) }}
            </b-table-column>
            <template #empty>
                <p class="has-text-centered">
                    No crew yet. Who will be the first?
                </p>
            </template>
        </b-table>
    </main>
</template>
