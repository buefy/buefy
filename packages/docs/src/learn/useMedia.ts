import { onScopeDispose, readonly, ref } from 'vue'

function useMedia(condition: string) {
    const query = window.matchMedia(condition)
    const matches = ref(query.matches)
    const update = () => (matches.value = query.matches)
    query.addEventListener('change', update)
    onScopeDispose(() => query.removeEventListener('change', update))
    return readonly(matches)
}

/** Whether the code and the result don't fit next to each other. Same width as Bulma's `touch`. */
export const useNarrow = () => useMedia('(max-width: 1023px)')
/** Whether long lines of code have to wrap. */
export const usePhone = () => useMedia('(max-width: 768px)')
/** Whether the list of files fits next to the code. */
export const useBeside = () => useMedia('(min-width: 1280px)')
/** Whether 80 columns of code fit next to the list of files in a lesson. */
export const useWide = () => useMedia('(min-width: 1400px)')
