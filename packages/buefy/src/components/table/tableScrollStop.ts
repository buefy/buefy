import { onBeforeUnmount, onMounted, onUpdated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

/** What can take the focus, before looking at `tabindex` and `disabled`. */
const CONTROLS =
    'a[href], button, input, select, textarea, summary, audio[controls], video[controls], [contenteditable], [tabindex]'

/** What `followOverflow()` needs of a BTable. */
type ScrollableTable = Pick<ComponentPublicInstance, '$' | '$el'> & {
    scrollable: boolean
    $data: { _needsScrollStop: boolean }
}

/** Whether the arrow keys can't scroll the box, because Tab reaches nothing in it. */
function needsScrollStop(wrapper: HTMLElement) {
    const { overflowX, overflowY } = getComputedStyle(wrapper)
    const canScroll = (overflow: string) => overflow === 'auto' || overflow === 'scroll'
    const scrolls =
        (canScroll(overflowX) && wrapper.scrollWidth > wrapper.clientWidth) ||
        (canScroll(overflowY) && wrapper.scrollHeight > wrapper.clientHeight)
    if (!scrolls) return false
    return ![...wrapper.querySelectorAll<HTMLElement>(CONTROLS)].some(
        (control) =>
            control.tabIndex >= 0 &&
            !control.matches(':disabled') &&
            control.getClientRects().length > 0,
    )
}

/**
 * Tells a scrollable table when it needs a tab stop of its own. Call it once, in `created()`. Does
 * nothing on a server.
 *
 * @remarks
 * Safari doesn't let the keyboard reach a box only because it scrolls, and older versions of Chrome
 * don't either. With a control in the table, the arrow keys scroll from there, so another stop would
 * only be in the way.
 */
export function followOverflow(table: ScrollableTable) {
    let observed: Element[] = []
    let observer: ResizeObserver | undefined

    const observe = () => {
        // missing in jsdom, where nothing has a size
        if (typeof ResizeObserver === 'undefined') return
        const wrapper: HTMLElement | null = table.scrollable
            ? table.$el.querySelector(':scope > .table-wrapper')
            : null
        const next = wrapper ? [wrapper, wrapper.querySelector(':scope > .table')!] : []
        if (wrapper) table.$data._needsScrollStop = needsScrollStop(wrapper)
        if (next.length === observed.length && next.every((el, i) => el === observed[i])) return
        observer?.disconnect()
        observed = next
        if (!wrapper) {
            table.$data._needsScrollStop = false
            return
        }
        observer = new ResizeObserver(() => {
            table.$data._needsScrollStop = needsScrollStop(wrapper)
        })
        observed.forEach((element) => observer!.observe(element))
    }

    onMounted(observe, table.$)
    onUpdated(observe, table.$)
    onBeforeUnmount(() => observer?.disconnect(), table.$)
}
