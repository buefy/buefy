import { readonly, ref } from 'vue'

/** The query is never removed: this module lives as long as the page. */
function follow(condition: string) {
    const query = window.matchMedia(condition)
    const matches = ref(query.matches)
    query.addEventListener('change', () => {
        matches.value = query.matches
    })
    return readonly(matches)
}

// Same width as Bulma's `touch`
const isTouch = follow('(max-width: 1023px)')
// The text between the sidebar and the list keeps at least 720 px
const isWide = follow('(min-width: 1280px)')

/** Whether the window is too narrow for the sidebar of the docs. */
export const useTouch = () => isTouch
/** Whether the list of what is on a page fits next to the text and the sidebar. */
export const useWide = () => isWide
