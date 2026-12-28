<template>
    <section class="api-view" @click="onClick">
        <SectionTitle id="api-view" class="title is-4"> API </SectionTitle>

        <template v-for="component in sections" :key="component.title">
            <div>
                <h3 v-if="component.title" class="subtitle">
                    {{ component.title }}
                </h3>
                <b-tabs :animated="false">
                    <b-tab-item v-for="tab in component.tabs" :key="tab.label" :label="tab.label">
                        <b-table
                            :mobile-cards="false"
                            :data="tab.rows"
                            :columns="tab.columns"
                            :row-class="classOf" />
                    </b-tab-item>
                </b-tabs>
            </div>
        </template>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BTable, BTabs, BTabItem } from 'buefy'

import { API_KINDS, apiRowId, apiRowName } from '@/utils/apiRows'
import type { ApiKind } from '@/utils/apiRows'
import SectionTitle from './SectionTitle.vue'

export interface PropInfo {
    name: string
    description: string
    type: string
    values: string
    default: string
}

export interface SlotInfo {
    name: string
    description: string
    props?: string
}

export interface EventInfo {
    name: string
    description: string
    parameters?: string
}

export interface MethodInfo {
    name: string
    description: string
    parameters?: string
    return?: string
}

export interface ComponentInfo {
    title?: string
    props?: PropInfo[]
    slots?: SlotInfo[]
    events?: EventInfo[]
    methods?: MethodInfo[]
}

/** The name of a row is what a link to it scrolls to and focuses. */
const nameColumn = (label: string) => ({
    label,
    field: 'name',
    renderHtml: true,
    tdAttrs: ({ id }: { id: string }) => ({ id, tabindex: -1 }),
})
const description = { label: 'Description', field: 'description', renderHtml: true }
const parameters = { label: 'Parameters', field: 'parameters', renderHtml: true }

const TABS: Record<ApiKind, { label: string; columns: object[] }> = {
    props: {
        label: 'Properties',
        columns: [
            nameColumn('Name'),
            description,
            { label: 'Type', field: 'type' },
            { label: 'Values', field: 'values', renderHtml: true },
            { label: 'Default', field: 'default', renderHtml: true },
        ],
    },
    slots: {
        label: 'Slots',
        columns: [
            nameColumn('Slot name'),
            description,
            { label: 'Props (if scoped)', field: 'props', renderHtml: true },
        ],
    },
    events: { label: 'Events', columns: [nameColumn('Name'), description, parameters] },
    methods: {
        label: 'Methods',
        columns: [
            nameColumn('Name'),
            description,
            parameters,
            { label: 'Return', field: 'return', renderHtml: true },
        ],
    },
}

/** The cells hold HTML, where `Array<Object>` would be an element. It takes up room at first. */
const asText = (type: string) => type.replace(/<(?=[A-Z])/g, '&lt;')

/**
 * The tables of a component. Every row has an address, such as `#api-table-prop-sticky-header`,
 * and the router opens the tab that it is in. Without an animation, because the page would be too
 * long while two tabs show.
 */
export default defineComponent({
    components: {
        BTable,
        BTabs,
        BTabItem,
        SectionTitle,
    },
    props: {
        data: Array<ComponentInfo>,
    },
    data() {
        // Not computed, because the route changes before the page does
        return { page: this.$route.meta.path.split('/').pop()! }
    },
    computed: {
        sections() {
            return (this.data ?? []).map((component) => ({
                title: component.title,
                tabs: (Object.keys(TABS) as ApiKind[])
                    .filter((kind) => component[kind])
                    .map((kind) => ({
                        ...TABS[kind],
                        rows: component[kind]!.map((row) => {
                            const name = apiRowName(row.name)
                            const id = apiRowId(this.page, component.title, kind, name)
                            const label = `Link to ${API_KINDS[kind]} ${name}`
                            const link = `<a class="api-row-link" href="#${id}" aria-label="${label}">#</a>`
                            const type = 'type' in row ? asText(row.type) : undefined
                            return { ...row, id, type, name: `${row.name} ${link}` }
                        }),
                    })),
            }))
        },
    },
    methods: {
        classOf({ id }: { id: string }) {
            return this.$route.hash === `#${id}` ? 'is-linked' : ''
        },
        /** The links are in the HTML of the table, where they can't be `router-link`s. */
        onClick(event: MouseEvent) {
            const link = (event.target as Element).closest('.api-row-link')
            if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            this.$router.push({ hash: link.getAttribute('href')! })
        },
    },
})
</script>
