import type { Directive } from 'vue'

/**
 * A hidden element can't take the focus, so it must not count as the first or the last one: the X of
 * a modal is hidden while the modal opens. jsdom and older browsers can't tell. A button can also be
 * disabled by the fieldset around it.
 */
const canTakeFocus = (element: Element) =>
    !element.matches(':disabled') &&
    element.checkVisibility?.({ visibilityProperty: true }) !== false

/**
 * Whether Tab may stop at something in here that `findFocusable()` doesn't know: in a custom
 * element, at the controls of a video, or at an element that scrolls.
 */
const hasUnknownStop = (el: Element) =>
    Array.from(el.querySelectorAll('*')).some(
        (element) =>
            element.localName.includes('-') ||
            element.matches('audio[controls], video[controls]') ||
            (element.scrollHeight > element.clientHeight &&
                /auto|scroll/.test(getComputedStyle(element).overflowY)),
    )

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
                                     summary,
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
        if (event.key !== 'Tab') return
        const target = event.target as Element
        // Look up the focusable elements on every key event: they can change between
        // events (e.g. changing month in a datepicker) or appear after mount (#4397)
        const visible = Array.from(findFocusable(el) ?? []).filter(canTakeFocus)
        // Tab skips a native button or input with `tabindex="-1"`, such as a disabled menu item, so
        // it is not the last one. If there is nothing else, it still keeps the focus in here.
        const inTabOrder = visible.filter((element) => element.getAttribute('tabindex') !== '-1')
        const focusable = inTabOrder.length > 0 ? inTabOrder : visible
        if (focusable.length === 0) {
            // a modal with only text: the focus is on the modal itself, and has to stay there
            if (target === el && !hasUnknownStop(el)) event.preventDefault()
            return
        }
        const isProgrammatic = Array.from(findFocusable(el, true)!).includes(target)
        const firstFocusable = focusable[0]
        const lastFocusable = focusable[focusable.length - 1]

        // An element that Tab skips can have the focus too, such as the modal itself right after it
        // opened (#4680). Only for those: before the first one can also be a custom element. A trap
        // inside of this one may have handled the key already.
        const isBeforeFirst =
            (target === el || isProgrammatic) &&
            !event.defaultPrevented &&
            (firstFocusable.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_PRECEDING) !==
                0
        // Before the last one, the browser finds the next one itself. If Tab skips all of them, it
        // would leave.
        const isAfterLast =
            isProgrammatic &&
            !event.defaultPrevented &&
            (inTabOrder.length === 0 ||
                !(target.compareDocumentPosition(lastFocusable) & Node.DOCUMENT_POSITION_FOLLOWING))

        if (event.shiftKey && (target === firstFocusable || isBeforeFirst)) {
            event.preventDefault()
            ;(lastFocusable as HTMLElement).focus()
        } else if (!event.shiftKey && (target === lastFocusable || isAfterLast)) {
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
