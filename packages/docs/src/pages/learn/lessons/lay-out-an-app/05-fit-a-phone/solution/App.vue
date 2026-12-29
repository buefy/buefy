<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { BButton, BCheckbox, BSidebar, BTabItem, BTabs } from 'buefy'
import AppMenu from './components/AppMenu.vue'
import AppNavbar from './components/AppNavbar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'
import { records } from './data'

const page = ref('All throwbacks')
const isDrawerOpen = ref(false)
const opener = ref<InstanceType<typeof BButton>>()
const drawer = ref<HTMLElement>()

watch(isDrawerOpen, async (isOpen) => {
    await nextTick()
    if (isOpen) drawer.value?.querySelector('a')?.focus()
    else opener.value?.$el.focus()
})

function keepFocus(event: KeyboardEvent) {
    const stops = drawer.value!.querySelectorAll<HTMLElement>('a, button')
    const first = stops[0]
    const last = stops[stops.length - 1]
    if (document.activeElement !== (event.shiftKey ? first : last)) return
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
}

function choose(name: string) {
    page.value = name
    isDrawerOpen.value = false
}

const tab = ref('list')
const wantsNews = ref(false)

const facts = [
    { name: 'Throwbacks', value: records.length },
    { name: 'Best rating', value: Math.max(...records.map((r) => r.rating)) },
    { name: 'Oldest', value: Math.min(...records.map((r) => r.year)) },
]
</script>

<template>
    <AppNavbar :inert="isDrawerOpen || undefined" />
    <main class="section" :inert="isDrawerOpen || undefined">
        <b-button
            ref="opener"
            class="is-hidden-tablet mb-4"
            icon-left="menu"
            :aria-expanded="isDrawerOpen"
            @click="isDrawerOpen = true">
            Pages
        </b-button>
        <div class="columns">
            <div class="column is-3 is-hidden-mobile">
                <AppMenu :page="page" @choose="choose" />
            </div>
            <div class="column">
                <h1 class="title">{{ page }}</h1>
                <div class="columns">
                    <div
                        v-for="{ name, value } in facts"
                        :key="name"
                        class="column">
                        <div class="box">
                            <p>{{ name }}</p>
                            <p class="title is-4">{{ value }}</p>
                        </div>
                    </div>
                </div>
                <b-tabs v-model="tab">
                    <b-tab-item label="List" value="list">
                        <ThrowbackTable />
                    </b-tab-item>
                    <b-tab-item label="Settings" value="settings">
                        <b-checkbox v-model="wantsNews">
                            Send me new throwbacks
                        </b-checkbox>
                    </b-tab-item>
                </b-tabs>
                <p>Open tab: {{ tab }}</p>
            </div>
        </div>
    </main>

    <b-sidebar v-model="isDrawerOpen" fullheight overlay>
        <div ref="drawer" class="p-4" @keydown.tab="keepFocus">
            <AppMenu :page="page" @choose="choose" />
            <b-button class="mt-4" @click="isDrawerOpen = false">
                Close
            </b-button>
        </div>
    </b-sidebar>
</template>
