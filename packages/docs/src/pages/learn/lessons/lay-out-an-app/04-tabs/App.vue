<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { BButton, BSidebar } from 'buefy'
import AppMenu from './components/AppMenu.vue'
import AppNavbar from './components/AppNavbar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'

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
                <ThrowbackTable />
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
