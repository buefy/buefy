<template>
    <section class="variables-view">
        <SectionTitle id="variables-view" class="title is-4"> Variables </SectionTitle>
        <p>You can use these variables to customize this component.</p>

        <b-table v-if="isReady" :mobile-cards="false" :data="data" :columns="variablesColumns" />

        <b-message type="is-info" v-if="link">
            <div class="content">
                <p>
                    See all variables in the
                    <a :href="link" target="_blank" rel="noopener"> Bulma documentation </a>.
                </p>
            </div>
        </b-message>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage, BTable } from 'buefy'

import { useTurn } from '@/composables/useTurn'
import SectionTitle from './SectionTitle.vue'

interface VariableInfo {
    name?: string
    description?: string
    default?: string
    sass?: string
    css?: string
}

export default defineComponent({
    components: { BMessage, BTable, SectionTitle },
    props: {
        data: Array<VariableInfo>,
        link: String,
    },
    setup() {
        return { isReady: useTurn() }
    },
    computed: {
        variablesColumns() {
            const columns = []
            if (this.data!.some((d) => d.name !== undefined)) {
                columns.push({
                    label: 'Name',
                    field: 'name',
                    renderHtml: true,
                })
            }
            if (this.data!.some((d) => d.sass !== undefined)) {
                columns.push({
                    label: 'Sass',
                    field: 'sass',
                    renderHtml: true,
                })
            }
            if (this.data!.some((d) => d.css !== undefined)) {
                columns.push({
                    label: 'CSS',
                    field: 'css',
                    renderHtml: true,
                })
            }
            // if (this.data!.some((d) => d.description !== undefined)) {
            //     columns.push({
            //         label: 'Description',
            //         field: 'description',
            //         renderHtml: true
            //     })
            // }
            if (this.data!.some((d) => d.default !== undefined)) {
                columns.push({
                    label: 'Default',
                    field: 'default',
                    renderHtml: true,
                })
            }
            return columns
        },
    },
})
</script>
