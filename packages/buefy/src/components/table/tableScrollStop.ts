import { onBeforeUnmount, onMounted, onUpdated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { findPart } from '../../utils/cssAdapter'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

/** A component that extends BTable can have a template without the tag. */
const TABLE = ':scope > table, :scope > .table'

/** What can take the focus, before looking at `tabindex` and `disabled`. */
const CONTROLS =
    'a[href], button, input, select, textarea, summary, audio[controls], video[controls], [contenteditable], [tabindex]'

/** What `followOverflow()` needs of a BTable. */
type ScrollableTable = Pick<ComponentPublicInstance, '$' | '$el' | '$refs'> & {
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
    for (const control of wrapper.querySelectorAll<HTMLElement>(CONTROLS)) {
        const isEnabled = control.tabIndex >= 0 && !control.matches(':disabled')
        if (isEnabled && control.getClientRects().length > 0) return false
    }
    return true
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
    let stopObserving = () => {}

    const observe = () => {
        // rendered and removed in the same flush (#4402). In jsdom, nothing has a size
        if (isUnmounting(table) || typeof ResizeObserver === 'undefined') return
        const wrapper = table.scrollable
            ? (findPart(table, table.$el, ':scope > .table-wrapper', 'wrapper') as HTMLElement)
            : undefined
        const fieldsets = wrapper ? fieldsetsAround(wrapper) : []
        // the table can move into another fieldset
        const next = wrapper ? [wrapper, wrapper.querySelector(TABLE)!, ...fieldsets] : []
        if (next.length === observed.length && next.every((el, i) => el === observed[i])) return
        stopObserving()
        observed = next
        if (wrapper) {
            stopObserving = observeStop(wrapper, fieldsets, (isNeeded) => {
                table.$data._needsScrollStop = isNeeded
            })
        } else {
            table.$data._needsScrollStop = false
        }
    }

    onMounted(observe, table.$)
    onUpdated(observe, table.$)
    onBeforeUnmount(() => {
        markUnmounting(table)
        stopObserving()
    }, table.$)
}

/** They disable what is in them, also when only the outer one is disabled. */
function fieldsetsAround(element: Element) {
    const fieldsets: Element[] = []
    let fieldset = element.closest('fieldset')
    while (fieldset) {
        fieldsets.push(fieldset)
        fieldset = fieldset.parentElement?.closest('fieldset') ?? null
    }
    return fieldsets
}

/** Reports whether the box needs a stop, now and after each change. Returns what ends that. */
function observeStop(
    wrapper: HTMLElement,
    fieldsets: Element[],
    report: (isNeeded: boolean) => void,
) {
    let frame = 0
    const check = () => report(needsScrollStop(wrapper))

    // also calls it once at the start
    const resizeObserver = new ResizeObserver(check)
    resizeObserver.observe(wrapper)
    resizeObserver.observe(wrapper.querySelector(TABLE)!)

    // Rows can change without a new size, and without an update of the table: another page, or a
    // button that is disabled. Once per frame, because each check looks at the layout.
    const controlObserver = new MutationObserver((records) => {
        // the stop itself
        if (records.every(({ target, type }) => target === wrapper && type === 'attributes')) return
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(check)
    })
    controlObserver.observe(wrapper, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['disabled', 'tabindex', 'href'],
    })
    fieldsets.forEach((fieldset) =>
        controlObserver.observe(fieldset, { attributeFilter: ['disabled'] }),
    )

    return () => {
        cancelAnimationFrame(frame)
        resizeObserver.disconnect()
        controlObserver.disconnect()
    }
}
