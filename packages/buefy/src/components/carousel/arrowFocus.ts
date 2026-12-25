import { nextTick } from 'vue'

/*
 * To be called before an arrow disappears, which happens at the first and the last item.
 * If it has the focus, the other arrow gets it.
 *
 * @internal
 */
export async function keepArrowFocus(arrows: HTMLElement | undefined) {
    const arrow = arrows?.querySelector<HTMLElement>(':focus')
    if (!arrow) return
    await nextTick()
    if (arrow.style.display !== 'none') return
    const other = arrow.nextElementSibling ?? arrow.previousElementSibling
    // the user may be reading another part of the page
    ;(other as HTMLElement | null)?.focus({ preventScroll: true })
}
