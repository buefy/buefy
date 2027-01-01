<template>
    <div class="docs-bar">
        <button
            ref="button"
            type="button"
            class="docs-bar-button"
            aria-haspopup="dialog"
            aria-controls="docs-drawer"
            :aria-expanded="isOpen"
            @click="open">
            <b-icon icon="menu" aria-hidden="true" />
            Docs menu
        </button>
        <slot />

        <b-sidebar
            :model-value="isOpen"
            overlay
            fullheight
            @mousedown="keepFocus"
            @update:model-value="!$event && close()">
            <div
                id="docs-drawer"
                ref="drawer"
                class="docs-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Docs menu"
                tabindex="-1">
                <div class="docs-drawer-head">
                    <SidebarSearch />
                    <button
                        type="button"
                        class="docs-drawer-close"
                        aria-label="Close the docs menu"
                        @click="close">
                        <b-icon icon="close" aria-hidden="true" />
                    </button>
                </div>
                <div class="sidebar-menu" @click="onClick">
                    <DocsMenu :menu="menu" />
                </div>
                <SideBarAds v-if="hasAds" />
            </div>
        </b-sidebar>
    </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BIcon, BSidebar } from 'buefy'

import DocsMenu from '@/components/DocsMenu.vue'
import SideBarAds from '@/components/SideBarAds.vue'
import SidebarSearch from '@/components/SidebarSearch.vue'
import { useAdConsent } from '@/composables/useAdConsent'
import { useSearch } from '@/composables/useSearch'
import { useTall } from '@/composables/useTouch'
import type { PageTree } from '@/data/menu'
import { focusPageTitle } from '@/utils/focus'

/**
 * Takes the place of the sidebar on phones and tablets: a bar that stays at the top of the
 * window, whose button opens the same menu from the side. The slot is for more at the other end.
 */
defineProps<{ menu: PageTree[] }>()

const router = useRouter()
const isTall = useTall()
const isOpen = ref(false)
/** From the first time that the menu opens: each opening would load another ad otherwise. */
const hasAds = ref(false)
const button = ref<HTMLElement>()
const drawer = ref<HTMLElement>()

/**
 * `b-sidebar` is no dialog of its own. It is outside of the app, so with the app inert, neither
 * Tab nor a screen reader leaves the drawer.
 */
function setInert(value: boolean) {
    document.getElementById('app')?.toggleAttribute('inert', value)
}

async function open() {
    isOpen.value = true
    if (isTall.value) hasAds.value = true
    await nextTick()
    setInert(true)
    // The page that is shown, which also scrolls the menu to it
    const link = drawer.value!.querySelector<HTMLElement>('[aria-current="page"]')
    link?.scrollIntoView({ block: 'center' })
    const target = link ?? drawer.value!.querySelector<HTMLElement>('.docs-drawer-close')
    target?.focus({ preventScroll: true })
}

function hide() {
    isOpen.value = false
    setInert(false)
}
function close() {
    hide()
    button.value?.focus({ preventScroll: true })
}
/** A press next to the drawer, such as the second one of a double click on the button. */
function keepFocus(event: MouseEvent) {
    if (!drawer.value?.contains(event.target as Node)) event.preventDefault()
}

// The button that was clicked is gone then, and the focus would leave the drawer
watch(useAdConsent().consent, () => isOpen.value && drawer.value?.focus({ preventScroll: true }), {
    flush: 'post',
})

onBeforeUnmount(async () => {
    if (!isOpen.value) return
    setInert(false)
    // The window got wider, and the sidebar takes over
    await nextTick()
    const link = document.querySelector<HTMLElement>('.sidebar [aria-current="page"]')
    if (link) link.focus({ preventScroll: true })
    else focusPageTitle()
})

// At once, because the search remembers what has the focus, to give it back later
watch(useSearch().isOpen, (value) => value && isOpen.value && close(), { flush: 'sync' })

/** For the link of the page that is shown, which opens no other page. */
function onClick(event: MouseEvent) {
    // Such as for a new tab
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const link = (event.target as Element).closest('a')
    if (link?.getAttribute('aria-current') !== 'page') return
    hide()
    focusPageTitle()
}
// The other links and the back button. The menu stays open until the page has loaded.
const stop = router.afterEach(async (to, from) => {
    if (!isOpen.value) return
    hide()
    if (to.path !== from.path) return
    await nextTick()
    focusPageTitle(to.hash)
})
onBeforeUnmount(stop)
</script>
