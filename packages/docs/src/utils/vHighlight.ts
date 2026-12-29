import type { DirectiveBinding, ObjectDirective } from 'vue'

import hljs from './highlight'

/** Elements that are too far away to be colored yet, with the text to use instead of their own. */
const waiting = new Map<Element, string | undefined>()
let observer: IntersectionObserver | undefined

function highlightCodeBlocks(el: Element, value?: string) {
    const targets = el.querySelectorAll('code')
    for (const target of targets) {
        // if a value is directly assigned to the directive, use this
        // instead of the element content.
        if (value) {
            target.innerHTML = value
        } else if (target.children.length) {
            // Still colored: Vue changed something else, and new text would have no elements
            continue
        }
        // hljs v11 refuses to re-highlight an element once it's marked
        // `data-highlighted`, so clear it before every pass. Vue has
        // already patched `target`'s plain text via its own reactive
        // text-interpolation update by the time this hook runs.
        delete target.dataset.highlighted
        hljs.highlightElement(target)
    }
}

function highlightWaiting(elements: Iterable<Element>) {
    for (const el of elements) {
        if (!waiting.has(el)) continue
        const value = waiting.get(el)
        forget(el)
        highlightCodeBlocks(el, value)
    }
}

function forget(el: Element) {
    waiting.delete(el)
    observer?.unobserve(el)
}

function wait(el: HTMLElement, value?: string) {
    if (!observer) {
        observer = new IntersectionObserver(
            (entries) =>
                highlightWaiting(
                    entries.filter((entry) => entry.isIntersecting).map(({ target }) => target),
                ),
            // Two or three screens, so that nobody sees a block without colors
            { rootMargin: '2000px 0px' },
        )
        // Paper has all of the page
        window.addEventListener('beforeprint', () => highlightWaiting([...waiting.keys()]))
    }
    // It has the padding of the block, so the page has its final height
    el.querySelectorAll('code').forEach((code) => code.classList.add('hljs'))
    waiting.set(el, value)
    observer.observe(el)
}

type Binding = DirectiveBinding<string | undefined>

/**
 * `v-highlight` colors the code blocks in an element.
 *
 * With `v-highlight.lazy` it does so when they come near the window. A page with many examples
 * would spend most of its first second on code that is folded and far below.
 */
export default {
    beforeMount(el: HTMLElement, { value, modifiers }: Binding) {
        // jsdom has no `IntersectionObserver`
        if (modifiers.lazy && 'IntersectionObserver' in window) wait(el, value)
        else highlightCodeBlocks(el, value)
    },
    updated(el: HTMLElement, { value }: Binding) {
        if (waiting.has(el)) waiting.set(el, value)
        else highlightCodeBlocks(el, value)
    },
    unmounted: forget,
} satisfies ObjectDirective<HTMLElement, string | undefined>
