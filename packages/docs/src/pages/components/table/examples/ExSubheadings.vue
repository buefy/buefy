<template>
    <section>
        <b-table :data="data">
            <b-table-column
                field="id"
                label="ID"
                width="100"
                numeric
                subheading="Total:"
                v-slot="props">
                {{ props.row.id }}
            </b-table-column>
            <b-table-column field="contributor" label="Contributor" v-slot="props">
                {{ props.row.contributor }}
            </b-table-column>
            <b-table-column field="posts" label="Posts" :subheading="18" v-slot="props">
                {{ props.row.posts }}
            </b-table-column>
            <b-table-column field="comments" label="Comments">
                <template #subheading>
                    <i>60</i>
                </template>
                <template v-slot="props">
                    {{ props.row.comments }}
                </template>
            </b-table-column>
        </b-table>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BTable, BTableColumn } from 'buefy'

export default defineComponent({
    components: {
        BTable,
        BTableColumn,
    },
    data() {
        return {
            data: [
                { id: 1, contributor: 'Jesse Simmons', posts: 2, comments: 5 },
                { id: 2, contributor: 'John Jacobs', posts: 11, comments: 42 },
                { id: 3, contributor: 'Tina Gilbert', posts: 0, comments: 7 },
                {
                    id: 4,
                    contributor: 'Clarence Flores',
                    posts: 4,
                    comments: 4,
                },
                { id: 5, contributor: 'Anne Lee', posts: 1, comments: 2 },
            ],
        }
    },
})
</script>
