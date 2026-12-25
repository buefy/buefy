import { nextTick } from 'vue'

/*
 * Runs the action of an arrow that was pressed with the keyboard. The arrow disappears at
 * the first or last item, so the other one gets the focus then.
 *
 * @internal
 */
export async function runArrowAction(event: KeyboardEvent, action: () => void) {
    // a held key moves only once, as with native buttons
    if (event.repeat) return
    const arrow = event.currentTarget as HTMLElement
    action()
    await nextTick()
    if (arrow.style.display !== 'none') return
    const other = arrow.nextElementSibling ?? arrow.previousElementSibling
    ;(other as HTMLElement | null)?.focus()
}
