import { readonly, ref } from 'vue'

// Same width as Bulma's `touch`
const query = window.matchMedia('(max-width: 1023px)')
const isTouch = ref(query.matches)

// Never removed: this module lives as long as the page
query.addEventListener('change', () => {
    isTouch.value = query.matches
})

/** Whether the window is too narrow for the sidebar of the docs. */
export const useTouch = () => readonly(isTouch)
