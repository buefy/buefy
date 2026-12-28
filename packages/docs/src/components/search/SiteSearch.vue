<template>
    <b-loading :model-value="isWaiting" />
    <component
        :is="dialog"
        v-if="dialog && shown"
        :key="shown"
        :is-open="isOpen"
        :search="searchPages"
        :is-complete="isComplete"
        @close="close"
        @choose="goTo" />
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BLoading, ToastProgrammatic } from 'buefy'

import { isMacOS, useSearch } from '@/composables/useSearch'
import { focusPageTitle, isShown } from '@/utils/focus'
import type SearchDialog from './SearchDialog.vue'
import type { Search } from './results'

/**
 * Opens the search on every page, by its buttons and by the keyboard. The dialog and what it
 * searches load when somebody opens it for the first time.
 */
const router = useRouter()
const { isOpen, open, close } = useSearch()
const dialog = shallowRef<typeof SearchDialog>()
const searchPages = shallowRef<Search>(() => [])
/** Whether the search knows more than the titles of the pages. */
const isComplete = ref(false)
/** A key, so that the dialog is new each time: empty, and with the focus in the field. */
const shown = ref(0)
/** The dialog takes a while to load. */
const isWaiting = ref(false)
let count = 0
let opener: Element | null = null
/** Another page opens, so the focus goes there. */
let isLeaving = false

let loading: Promise<void> | undefined
function load() {
    loading ??= Promise.all([
        import('./SearchDialog.vue'),
        import('./searchPages'),
        // The titles are here already, so the search still works without it
        import('virtual:search-index').catch((error) => console.error(error)),
    ]).then(([component, { createSearch }, index]) => {
        searchPages.value = createSearch(index?.default)
        isComplete.value = !!index
        dialog.value = component.default
    })
    // The next try starts afresh
    loading.catch(() => (loading = undefined))
    return loading
}

/** Most people point at the button first, so the dialog is there when they click. */
function preload({ target }: Event) {
    if (dialog.value || !(target instanceof Element)) return
    if (!target.closest('.docs-search-button, .sidebar-search-button')) return
    load().catch(() => {}) // `show` tells it
}

async function show() {
    const id = ++count
    if (!dialog.value) {
        const timer = setTimeout(() => (isWaiting.value = true), 200)
        const isCurrent = () => isOpen.value && id === count
        try {
            await load()
        } catch (error) {
            if (!isCurrent()) return
            // Offline, or the files have new names since the page was opened
            console.error(error)
            close()
            new ToastProgrammatic().open({
                message: 'The search did not load. Reload the page and try again.',
                type: 'is-danger',
            })
        } finally {
            clearTimeout(timer)
            if (id === count) isWaiting.value = false
        }
        // Closed again while it was loading
        if (!isCurrent()) return
    }
    shown.value = id
}

async function giveFocusBack() {
    // Until the page is as it was. The dialog hides the button of the customizer.
    await nextTick()
    if (isOpen.value) return
    // By shortcut nothing may have had the focus, and Tab would then start at the end of the page
    if (isShown(opener) && opener !== document.body) {
        opener.focus({ preventScroll: true })
        if (document.activeElement === opener) return
    }
    const button = [...document.querySelectorAll('.docs-search-button')].find(isShown)
    button?.focus({ preventScroll: true })
}

async function goTo(path: string) {
    isLeaving = true
    close()
    const { path: from } = router.currentRoute.value
    try {
        await router.push(path)
    } catch {
        // `onErrorGlobal` of the router opens the page in another way
        return
    }
    const { path: to, hash } = router.currentRoute.value
    if (to === from) focusPageTitle(hash)
}
// Such as with the back button
const stop = router.afterEach(async (to, from, failure) => {
    if (!isOpen.value || failure) return
    isLeaving = true
    close()
    if (to.path !== from.path) return
    await nextTick()
    focusPageTitle(to.hash)
})
onBeforeUnmount(stop)

watch(isOpen, (value) => {
    if (value) {
        isLeaving = false
        opener = document.activeElement
        show()
    } else {
        isWaiting.value = false
        if (!isLeaving) giveFocusBack()
    }
})

/** Fields that take text. A checkbox or a slider has no use for the keys of the search. */
const TEXT_FIELDS = `textarea, select, [contenteditable]:not([contenteditable="false"]),
    input:not([type=checkbox], [type=radio], [type=range], [type=color], [type=file],
    [type=button], [type=submit], [type=reset], [type=image])`
const isTyping = (target: EventTarget | null) =>
    target instanceof Element && !!target.closest(TEXT_FIELDS)

/** The search would open behind it. The docs menu isn't one of them, because it makes room. */
const isBehindDialog = () =>
    [...document.querySelectorAll('.modal.is-active, [aria-modal="true"], dialog[open]')].some(
        (element) => isShown(element) && !element.matches('.search-dialog, .docs-drawer'),
    )

function onKeydown(event: KeyboardEvent) {
    const { key, code, target, altKey, ctrlKey, metaKey, shiftKey } = event
    if (event.defaultPrevented || event.isComposing || altKey) return
    // The dialog has its own, once it is there
    if (key === 'Escape' && isOpen.value && !dialog.value) close()
    // Other alphabets have no K, but the key is at the same place
    const isK = /^\p{Script=Latin}$/u.test(key) ? key.toLowerCase() === 'k' : code === 'KeyK'
    // Ctrl+K on a Mac deletes the rest of a line, and Ctrl+Shift+K opens the console of Firefox
    const isShortcut = isK && !shiftKey && (isMacOS ? metaKey : ctrlKey)
    // With Shift on many keyboards
    const isSlash = key === '/' && !ctrlKey && !metaKey && !isTyping(target)
    if ((!isShortcut && !isSlash) || isBehindDialog()) return
    event.preventDefault()
    open()
}
onMounted(() => {
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('pointerover', preload)
    window.addEventListener('focusin', preload)
})
onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('pointerover', preload)
    window.removeEventListener('focusin', preload)
})
</script>
