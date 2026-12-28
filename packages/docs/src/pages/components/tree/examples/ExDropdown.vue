<template>
    <b-field label="City" label-for="tree-city">
        <b-dropdown
            ref="dropdown"
            expanded
            :mobile-modal="false"
            :trigger-tabindex="-1"
            @active-change="onActiveChange">
            <template #trigger="{ active }">
                <b-button
                    id="tree-city"
                    ref="button"
                    class="is-justify-content-space-between"
                    style="white-space: normal"
                    expanded
                    icon-right="menu-down"
                    aria-haspopup="dialog"
                    :aria-expanded="active"
                    :aria-label="`City: ${text}`">
                    {{ text }}
                </b-button>
            </template>

            <div
                class="px-3"
                role="dialog"
                aria-modal="true"
                aria-label="City"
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
                        selection-mode="single"
                        v-model:selected="selected"
                        aria-label="City"
                        @select="choose">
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
            city: 'porto',
            selected: 'porto',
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
            const path = this.paths[this.city] ?? []
            return path.map((place) => place.label).join(' / ') || 'Choose a city'
        },
    },
    methods: {
        onActiveChange(active: boolean) {
            if (!active) return
            this.search = ''
            this.openKeys = (this.paths[this.city] ?? []).map((place) => place.id)
            this.$nextTick(() => (this.$refs.search as InstanceType<typeof BInput>).focus())
        },
        choose(place: Place) {
            if (!place.children) {
                this.city = place.id
                ;(this.$refs.dropdown as InstanceType<typeof BDropdown>).toggle()
                this.focusButton()
            }
            // A click on a country only opens it, and one on the chosen city keeps it
            this.$nextTick(() => {
                this.selected = this.city
            })
        },
        focusButton() {
            ;(this.$refs.button as InstanceType<typeof BButton>).$el.focus()
        },
    },
})
</script>
