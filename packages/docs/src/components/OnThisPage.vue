<template>
    <div ref="root" class="on-this-page" :class="{ 'is-folded': folded }" @focusout="onFocusout">
        <button
            v-if="folded"
            ref="button"
            type="button"
            class="on-this-page-button"
            aria-controls="on-this-page"
            :aria-expanded="isOpen"
            @click="isOpen = !isOpen">
            On this page
            <b-icon :icon="isOpen ? 'chevron-up' : 'chevron-down'" aria-hidden="true" />
        </button>
        <nav
            v-show="isOpen || !folded"
            id="on-this-page"
            ref="list"
            tabindex="-1"
            aria-label="On this page"
            @keydown.esc="close">
            <p v-if="!folded" class="on-this-page-label" aria-hidden="true">On this page</p>
            <ul>
                <li v-for="{ id, text, level } in headings" :key="id">
                    <router-link v-slot="{ href }" custom :to="`#${id}`">
                        <a
                            :href="href"
                            :class="{ 'is-sub': level > 2 }"
                            :aria-current="id === current ? 'location' : undefined"
                            @click="go($event, id)"
                            >{{ text }}</a
                        >
                    </router-link>
                </li>
            </ul>
        </nav>
    </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BIcon } from 'buefy'

import type { PageHeading } from '@/composables/usePageHeadings'
import { useSearch } from '@/composables/useSearch'
import { focusPageTitle } from '@/utils/focus'

/**
 * Links to the headings of the page. A list next to the text, or a button that opens it where
 * there is no room.
 *
 * The `tabindex` keeps Firefox from stopping at the list itself, because it scrolls.
 */
const props = defineProps<{
    headings: readonly PageHeading[]
    /** Id of the one that is being read. */
    current?: string
    folded?: boolean
}>()

const router = useRouter()
const isOpen = ref(false)
const root = ref<HTMLElement>()
const button = ref<HTMLElement>()
const list = ref<HTMLElement>()

function close() {
    if (!isOpen.value) return
    isOpen.value = false
    button.value?.focus({ preventScroll: true })
}

async function go(event: MouseEvent, id: string) {
    // Such as for a new tab
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    await router.push(`#${id}`)
    isOpen.value = false
    await focusPageTitle(`#${id}`)
}

/** Tab leaves the list. Without a next element the window itself has lost the focus. */
function onFocusout({ relatedTarget }: FocusEvent) {
    if (relatedTarget && !root.value!.contains(relatedTarget as Node)) isOpen.value = false
}
function onPointerdown({ target }: PointerEvent) {
    if (!root.value!.contains(target as Node)) isOpen.value = false
}
onMounted(() => document.addEventListener('pointerdown', onPointerdown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerdown))

// At once, because the search remembers what has the focus, to give it back later
watch(useSearch().isOpen, (value) => value && close(), { flush: 'sync' })

/** Keeps the current link in view. Not with `scrollIntoView()`, which also scrolls the page. */
async function showCurrent() {
    await nextTick()
    const link = list.value?.querySelector<HTMLElement>('[aria-current]')
    if (!link) return
    const { top, bottom } = link.getBoundingClientRect()
    const box = list.value!.getBoundingClientRect()
    if (top < box.top || bottom > box.bottom) {
        list.value!.scrollTop += top - box.top - box.height / 2
    }
}
watch([() => props.current, isOpen], showCurrent)

// The window got wider or narrower, and the list goes to another place
onBeforeUnmount(async () => {
    if (!root.value!.contains(document.activeElement)) return
    await nextTick()
    void focusPageTitle()
})
</script>
