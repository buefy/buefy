import type { Directive } from 'vue'

const findFocusable = (element: Element | null | undefined, programmatic = false) => {
    if (!element) {
        return null
    }
    if (programmatic) {
        return element.querySelectorAll('*[tabindex="-1"]')
    }
    return element.querySelectorAll(`a[href]:not([tabindex="-1"]),
                                     area[href],
                                     input:not([disabled]),
                                     select:not([disabled]),
                                     textarea:not([disabled]),
                                     button:not([disabled]),
                                     iframe,
                                     object,
                                     embed,
                                     *[tabindex]:not([tabindex="-1"]),
                                     *[contenteditable]`)
}

// One handler per element, so each element removes its own handler on unmount.
// A single module-level variable used to pin the most recently mounted element
// (retaining it after unmount) and made earlier elements remove the wrong handler (#3846).
const handlers = new WeakMap<HTMLElement, (event: KeyboardEvent) => void>()

/*
 * Attach the trapping handler. Idempotent, because `updated` runs on every
 * re-render of the host.
 */
const bind = (el: HTMLElement) => {
    if (handlers.has(el)) return

    const onKeyDown = (event: KeyboardEvent) => {
        // Look up the focusable elements on every key event: they can change between
        // events (e.g. changing month in a datepicker) or appear after mount (#4397)
        const all = Array.from(findFocusable(el) ?? [])
        // Tab skips a native button or input with `tabindex="-1"`, such as the checkboxes of a tree,
        // so it is not the last one. If there is nothing else, it still keeps the focus in here.
        const inTabOrder = all.filter((element) => element.getAttribute('tabindex') !== '-1')
        const focusable = inTabOrder.length > 0 ? inTabOrder : all
        if (focusable.length === 0) return
        const isProgrammatic = Array.from(findFocusable(el, true)!).includes(
            event.target as Element,
        )
        const firstFocusable = focusable[0]
        const lastFocusable = focusable[focusable.length - 1]

        // such as a button with `tabindex="-1"` that a click or the app put the focus on
        const isBeforeFirst =
            isProgrammatic &&
            (firstFocusable.compareDocumentPosition(event.target as Element) &
                Node.DOCUMENT_POSITION_PRECEDING) !==
                0

        if (
            (event.target === firstFocusable || isBeforeFirst) &&
            event.shiftKey &&
            event.key === 'Tab'
        ) {
            event.preventDefault()
            ;(lastFocusable as HTMLElement).focus()
        } else if (
            (event.target === lastFocusable || isProgrammatic) &&
            !event.shiftKey &&
            event.key === 'Tab'
        ) {
            event.preventDefault()
            ;(firstFocusable as HTMLElement).focus()
        }
    }
    el.addEventListener('keydown', onKeyDown)
    handlers.set(el, onKeyDown)
}

const unbind = (el: HTMLElement) => {
    const onKeyDown = handlers.get(el)
    if (onKeyDown) {
        el.removeEventListener('keydown', onKeyDown)
        handlers.delete(el)
    }
}

const directive: Directive<HTMLElement, boolean | undefined> = {
    beforeMount(el, { value = true }) {
        if (value) bind(el)
    },
    // follow the bound value after mount, e.g. a `trap-focus` prop toggled later (#4397)
    updated(el, { value = true }) {
        if (value) {
            bind(el)
        } else {
            unbind(el)
        }
    },
    unmounted: unbind,
}

export default directive
