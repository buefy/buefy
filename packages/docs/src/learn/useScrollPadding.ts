import { onScopeDispose, watch } from 'vue'
import type { Ref } from 'vue'

/**
 * Keeps what the browser scrolls to, such as a heading that gets the focus, below a bar that
 * sticks to the top of the window. The bar can come and go. Its height is measured, because it
 * grows with the reader's text size.
 */
export function useScrollPadding(bar: Ref<HTMLElement | null | undefined>) {
    const { style } = document.documentElement
    let observer: ResizeObserver | undefined

    function stop() {
        observer?.disconnect()
        observer = undefined
        // The other pages have no bar
        style.removeProperty('scroll-padding-top')
    }

    watch(
        bar,
        (element) => {
            stop()
            if (!element) return
            const update = () => {
                style.setProperty('scroll-padding-top', `${element.offsetHeight}px`)
            }
            update()
            observer = new ResizeObserver(update)
            observer.observe(element)
        },
        { immediate: true, flush: 'post' },
    )
    onScopeDispose(stop)
}
