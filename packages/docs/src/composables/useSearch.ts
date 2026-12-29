import { readonly, ref } from 'vue'

const isOpen = ref(false)

/** The search is on every page. `SiteSearch.vue` shows it. */
export function useSearch() {
    return {
        isOpen: readonly(isOpen),
        open: () => {
            isOpen.value = true
        },
        close: () => {
            isOpen.value = false
        },
    }
}

export const isMacOS = /\(\s*Macintosh\s*;/.test(navigator.userAgent)
