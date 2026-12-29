import { onBeforeUnmount, onMounted, readonly, ref, shallowRef } from 'vue'
import type { Ref } from 'vue'

export interface PageHeading {
    id: string
    text: string
    level: number
}

const HEADINGS = 'h2[id], h3[id]'
/** What runs in here is not a part of the page's text, and changes all the time. */
const EXAMPLE = '.example'

const findHeadings = (root: Element) =>
    [...root.querySelectorAll(HEADINGS)].filter((heading) => !heading.closest(EXAMPLE))

function readHeading(heading: Element): PageHeading {
    // `SectionTitle.vue` has a link next to its text
    const title = document.getElementById(`${heading.id}-title`) ?? heading
    const text = title.textContent!.replace(/\s+/g, ' ').trim()
    return { id: heading.id, text, level: Number(heading.tagName[1]) }
}

/**
 * The headings of the page inside of `root` that a link can lead to, and the one that is being
 * read: the last one above a line at a quarter of the window.
 *
 * @remarks
 * Reads them from the rendered page, so no page has to list them, and again whenever the page
 * changes. It does so before the browser paints, so a layout that depends on them doesn't move.
 */
export function usePageHeadings(root: Readonly<Ref<HTMLElement | null>>) {
    const headings = shallowRef<PageHeading[]>([])
    const current = ref<string>()

    let elements: Element[] = []
    let scrollObserver: IntersectionObserver | undefined

    function followScroll() {
        scrollObserver?.disconnect()
        current.value = undefined
        // jsdom has none
        if (!('IntersectionObserver' in window)) return
        const above = new Set<Element>()
        scrollObserver = new IntersectionObserver(
            (entries) => {
                for (const { target, isIntersecting } of entries) {
                    if (isIntersecting) above.add(target)
                    else above.delete(target)
                }
                current.value = elements.filter((element) => above.has(element)).at(-1)?.id
            },
            // Everything above the window counts too, or a fast scroll would skip some
            { rootMargin: '1000000px 0px -75% 0px' },
        )
        for (const element of elements) scrollObserver.observe(element)
    }

    function update() {
        const found = findHeadings(root.value!)
        const list = found.map(readHeading)
        if (JSON.stringify(list) !== JSON.stringify(headings.value)) headings.value = list
        // Another page can have the same headings
        const isSame =
            found.length === elements.length && found.every((element, i) => element === elements[i])
        if (isSame) return
        elements = found
        followScroll()
    }

    const pageObserver = new MutationObserver((changes) => {
        const isOutside = ({ target }: MutationRecord) => !(target as Element).closest?.(EXAMPLE)
        if (changes.some(isOutside)) update()
    })
    onMounted(() => {
        update()
        pageObserver.observe(root.value!, { childList: true, subtree: true })
    })
    onBeforeUnmount(() => {
        pageObserver.disconnect()
        scrollObserver?.disconnect()
    })
    return { headings: readonly(headings), current: readonly(current) }
}
