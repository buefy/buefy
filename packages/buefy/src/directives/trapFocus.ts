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
        const focusable = findFocusable(el)
        if (!focusable || focusable.length === 0) return
        const focusableProg = findFocusable(el, true)
        const firstFocusable = focusable[0]
        const lastFocusable = focusable[focusable.length - 1]

        if (event.target === firstFocusable && event.shiftKey && event.key === 'Tab') {
            event.preventDefault()
            ;(lastFocusable as HTMLElement).focus()
        } else if (
            (event.target === lastFocusable ||
                Array.from(focusableProg!).indexOf(event.target as Element) >= 0) &&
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
