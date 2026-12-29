<template>
    <b-field label="Cities" label-for="tree-cities">
        <b-dropdown
            expanded
            :mobile-modal="false"
            :trigger-tabindex="-1"
            @active-change="onActiveChange">
            <template #trigger="{ active }">
                <b-button
                    id="tree-cities"
                    ref="button"
                    class="is-justify-content-space-between"
                    style="white-space: normal"
                    expanded
                    icon-right="menu-down"
                    aria-haspopup="dialog"
                    :aria-expanded="active"
                    :aria-label="`Cities: ${text}`">
                    {{ text }}
                </b-button>
            </template>

            <div
                class="px-3"
                role="dialog"
                aria-modal="true"
                aria-label="Cities"
                @keydown.esc="focusButton">
                <b-input
                    ref="search"
                    v-model="search"
                    icon="magnify"
                    placeholder="Search"
                    aria-label="Search"
                    @keydown.enter.prevent />
                <p role="status">{{ found ? '' : 'No places found' }}</p>
                <div class="mt-2" style="max-height: 16rem; overflow: auto">
                    <b-tree
                        :data="places"
                        :filter="search"
                        :expanded-keys="search ? allKeys : openKeys"
                        selection-mode="checkbox"
                        :checked-keys="cities ?? []"
                        aria-label="Cities"
                        @update:checked-keys="choose">
                        <!-- No folders and files -->
                        <template #icon />
                    </b-tree>
                </div>
            </div>
        </b-dropdown>
    </b-field>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton, BDropdown, BField, BInput, BTree } from 'buefy'

interface Place {
    id: string
    label: string
    children?: Place[]
}

export default defineComponent({
    components: { BButton, BDropdown, BField, BInput, BTree },
    data() {
        return {
            cities: ['lisbon', 'porto', 'paris'] as string[] | null,
            search: '',
            openKeys: [] as string[],
            places: [
                {
                    id: 'europe',
                    label: 'Europe',
                    children: [
                        {
                            id: 'portugal',
                            label: 'Portugal',
                            children: [
                                { id: 'lisbon', label: 'Lisbon' },
                                { id: 'porto', label: 'Porto' },
                            ],
                        },
                        {
                            id: 'france',
                            label: 'France',
                            children: [
                                { id: 'paris', label: 'Paris' },
                                { id: 'lyon', label: 'Lyon' },
                            ],
                        },
                    ],
                },
                {
                    id: 'asia',
                    label: 'Asia',
                    children: [
                        {
                            id: 'japan',
                            label: 'Japan',
                            children: [
                                { id: 'tokyo', label: 'Tokyo' },
                                { id: 'osaka', label: 'Osaka' },
                            ],
                        },
                    ],
                },
            ] as Place[],
        }
    },
    computed: {
        /** Each place with the ones above it, by its id. */
        paths() {
            const paths: Record<string, Place[] | undefined> = {}
            const add = (places: Place[], parents: Place[]) => {
                for (const place of places) {
                    const path = [...parents, place]
                    paths[place.id] = path
                    add(place.children ?? [], path)
                }
            }
            add(this.places, [])
            return paths
        },
        allKeys() {
            return Object.keys(this.paths)
        },
        found() {
            const search = this.search.toLowerCase()
            return Object.values(this.paths).some((path) =>
                path!.at(-1)!.label.toLowerCase().includes(search),
            )
        },
        text() {
            const names = (this.cities ?? []).flatMap((id) => this.paths[id]?.at(-1)?.label ?? [])
            return names.join(', ') || 'Choose cities'
        },
    },
    methods: {
        onActiveChange(active: boolean) {
            if (!active) return
            this.search = ''
            this.openKeys = (this.cities ?? []).flatMap((id) =>
                (this.paths[id] ?? []).map((place) => place.id),
            )
            this.$nextTick(() => (this.$refs.search as InstanceType<typeof BInput>).focus())
        },
        /** The keys also have the checked countries. */
        choose(ids: string[]) {
            this.cities = ids.filter((id) => !this.paths[id]?.at(-1)?.children)
        },
        focusButton() {
            ;(this.$refs.button as InstanceType<typeof BButton>).$el.focus()
        },
    },
})
</script>
