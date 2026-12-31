import { onBeforeUnmount, onUnmounted } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { getVisibleOrigin, isInside } from './menuTriggers'

// without $emit, which has another type in each component
type OverlayInstance = Pick<ComponentPublicInstance, '$' | '$el' | '$watch'>

/** The element that had the focus before an overlay opened. */
interface Opener {
    element: HTMLElement
    /** The overlay that the element is in, if any. */
    within?: FocusOverlay
    /** Where that overlay returns the focus, for when it closes first and takes the element along. */
    fallback: Opener | null
}

interface FocusOverlay {
    vm: OverlayInstance
    isOpen: boolean
    opener: Opener | null
    keepsFocus: () => boolean
    /** @returns `false` if nothing in it can take the focus. */
    focusInside: () => boolean
}

/** An overlay that has closed, but didn't return the focus yet. */
interface ClosedOverlay {
    root: Node | null
    opener: Opener | null
    /** What had opened after it. */
    above: FocusOverlay[]
}

interface OverlayFocusState {
    /** In the order in which they were opened. One that just closed stays until the page is updated. */
    overlays: FocusOverlay[]
    /** The loadings that cover the page. One that just closed stays until the page is updated. */
    loadings: OverlayInstance[]
    /** Of an overlay that closed below a loading. */
    waiting?: ClosedOverlay
    /** What got the focus back, until the user presses something. */
    returned?: { element: HTMLElement; vm: OverlayInstance; isRepeated: boolean }
    /** What gets the focus from an overlay right now, until its `focus` event is over. */
    receiver?: HTMLElement
    /** Ends `trackPresses()`, which runs at most once, maybe from another copy. */
    stopPresses?: () => void
}

// On the document, because each component's UMD bundle has its own copy of this module, like the
// state of `openOverlays.ts`. Only add to it, and don't rename its parts.
const STATE_KEY = Symbol.for('buefy.overlayFocus')

function getState(): OverlayFocusState {
    const holder = document as Document & { [STATE_KEY]?: OverlayFocusState }
    return (holder[STATE_KEY] ??= { overlays: [], loadings: [] })
}

/** An overlay can close after the tests of an app have removed the document. */
const hasPage = () => typeof window !== 'undefined' && typeof document !== 'undefined'

/** Also looks into custom elements, where `document.activeElement` is only the outer element. */
function getFocused(): HTMLElement | null {
    let focused = document.activeElement
    while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement
    if (focused === document.body || focused === document.documentElement) return null
    return focused as HTMLElement | null
}

/**
 * Whether a `focus` event comes from an overlay that gives the focus back, and not from the user.
 *
 * @remarks
 * For what opens with the focus, such as a field with `open-on-focus`: it would open again after
 * each dialog that it opened. Ask during the event. A later focus opens it as usual.
 */
export function isFocusReturning(): boolean {
    const { receiver } = getState()
    return !!receiver && receiver === getFocused()
}

/**
 * Opens something because it got the focus, unless an overlay only gives that back. It then opens
 * with the next click, because an element that has the focus gets no other event for that.
 *
 * @remarks
 * Call it during the `focus` event. For what no click opens; the pickers open with one anyway.
 */
export function openWithFocus(open: () => void) {
    const element = isFocusReturning() ? getState().receiver : undefined
    if (!element) {
        open()
        return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
        clearTimeout(timer)
        element.removeEventListener('click', onClick)
        element.removeEventListener('blur', stop)
    }
    const onClick = () => {
        clearTimeout(timer)
        // Once the click has closed what a click outside of it closes. Until then, it can also open
        // a dialog, which takes the focus, or remove the element.
        timer = setTimeout(() => {
            stop()
            if (element.isConnected) open()
        })
    }
    element.addEventListener('click', onClick)
    element.addEventListener('blur', stop)
}

/** Focuses an element, and lets `isFocusReturning()` know until the `focus` event is over. */
function returnFocusTo(element: HTMLElement) {
    const state = getState()
    const stop = () => {
        window.removeEventListener('focus', onFocus, true)
        if (state.receiver === element) state.receiver = undefined
    }
    // the window gets an event of its own. Later, so that the element gets this one first
    const onFocus = ({ target }: Event) => target !== window && setTimeout(stop)

    state.receiver = element
    // the user may have scrolled, or the app
    element.focus({ preventScroll: true })
    // While another window has the focus, the event only comes when the user returns to this one
    if (document.hasFocus()) stop()
    else window.addEventListener('focus', onFocus, true)
}

/** @returns `false` if the element can't take the focus: removed, hidden, disabled or inert. */
function tryFocus(element: HTMLElement | null | undefined): boolean {
    if (!element?.isConnected || typeof element.focus !== 'function') return false
    returnFocusTo(element)
    return isInside(element, getFocused())
}

/** An open overlay can be hidden, for example in a tab. jsdom and older browsers can't tell. */
const isShown = ({ $el }: OverlayInstance) =>
    !!$el?.isConnected && $el.checkVisibility?.() !== false

const initialFocus = new WeakMap<object, () => HTMLElement | undefined>()

/**
 * For a component that extends Modal and chooses what gets the focus when it opens. Call it in
 * `created()`.
 */
export function setInitialFocus(vm: object, getElement: () => HTMLElement | undefined) {
    initialFocus.set(vm, getElement)
}

export const hasInitialFocus = (vm: object) => initialFocus.has(vm)

export function getInitialFocus(vm: object): HTMLElement | undefined {
    return initialFocus.get(vm)?.()
}

function focusOpener({ opener, above }: ClosedOverlay, vm: OverlayInstance, isRepeated: boolean) {
    const state = getState()
    const top = [...state.overlays]
        .reverse()
        .find((item) => item.isOpen && item.keepsFocus() && isShown(item.vm))

    // The focus must not go behind the last modal. If that one opened first, the opener can still be
    // above it, in a sidebar or in a popup of the app. It isn't if both have the same opener, as for
    // two dialogs that open at once.
    const isBelow = !!top && above.includes(top)

    for (let current = isBelow ? null : opener; current; current = current.fallback) {
        if (top && top.opener?.element === current.element) break
        // the elements of a closed overlay can still be visible, until its transition ends
        if (current.within && !current.within.isOpen) continue
        const element = getVisibleOrigin(current.element)
        if (tryFocus(element)) {
            state.returned = { element: element!, vm, isRepeated }
            trackPresses()
            return
        }
        // `=== true`, because webpack 5.114.5 breaks a bare `if (a?.b())` (webpack/webpack#24674)
        if (current.within?.focusInside() === true) {
            trackPresses()
            return
        }
    }
    if (top?.focusInside()) trackPresses()
}

const MODIFIERS = ['Alt', 'AltGraph', 'Control', 'Meta', 'Shift']

/** The `keyup` events of presses that moved the focus with their `keydown`. */
const endsOfPresses = new WeakSet<Event>()

/**
 * Whether the press of this `keyup` already did something elsewhere, which then moved the focus
 * here. For a field that reacts to the `keyup`: the Enter that picks a day must not open the
 * calendar again.
 */
export const isEndOfPress = (event: Event) => endsOfPresses.has(event)

/**
 * Call it after moving the focus. It does two things:
 *
 * - An overlay can close while a key is still down, such as Enter in the field of a prompt. The
 *   browser sends the rest of that key press to the element that has the focus by then, which would
 *   click the button and open the overlay again. So it is ignored until the key is up.
 * - It forgets `returned` with the next press.
 *
 * It replaces an earlier call. Otherwise, overlays that open and close while nobody presses anything
 * would add up listeners, which keep the elements of all of them.
 */
export function trackPresses() {
    const state = getState()
    state.stopPresses?.()
    const { returned } = state
    let heldKey: string | undefined
    let isKeyDone = false
    const events = ['keydown', 'keypress', 'keyup', 'pointerdown', 'click'] as const

    const stop = () => {
        events.forEach((type) => window.removeEventListener(type, onPress, true))
        window.removeEventListener('blur', onBlur)
        if (state.stopPresses === stop) state.stopPresses = undefined
    }
    // the window doesn't get the `keyup` anymore
    const onBlur = () => {
        isKeyDone = true
        if (!returned) stop()
    }
    const onPress = (event: Event) => {
        const { type, key, repeat } = event as KeyboardEvent
        if (type === 'keypress' || (type === 'keydown' && repeat)) {
            if (isKeyDone) return
            heldKey = key
            event.preventDefault()
        } else if (type === 'keyup') {
            // of Ctrl+Enter, Ctrl can come up first
            if (isKeyDone || (heldKey ? key !== heldKey : MODIFIERS.includes(key))) return
            endsOfPresses.add(event)
            onBlur()
        } else {
            if (state.returned === returned) state.returned = undefined
            stop()
        }
    }
    events.forEach((type) => window.addEventListener(type, onPress, true))
    window.addEventListener('blur', onBlur)
    state.stopPresses = stop
}

/**
 * Returns the focus to the element that had it before the overlay opened (#4679).
 *
 * @remarks
 * Call it once, in `created()`. It runs after Vue has updated the page, and only if the focus would
 * get lost, so an app can move it somewhere else in a `close` handler or later. If the element is
 * gone, the focus goes to the overlay that contained it, or to where that one returns it. If it was
 * in a menu that closed, the trigger of the menu gets the focus. Does nothing on a server.
 *
 * @param isOpen - Has to be reactive.
 * @param options.coversPage - Whether nothing else can be used while it is open. The focus then
 * returns also if nothing has it, as after a click on the background. Otherwise only if it is in the
 * overlay, because the user may have clicked somewhere on the page.
 * @param options.keepsFocus - Whether the focus must not go to something behind it. It then goes
 * into this overlay when one above closes.
 */
export function returnFocusOnClose(
    vm: OverlayInstance,
    isOpen: () => boolean,
    options: { coversPage: () => boolean; keepsFocus?: () => boolean },
) {
    if (!hasPage()) return
    const { coversPage, keepsFocus = () => false } = options
    const state = getState()
    const { overlays } = state
    const overlay: FocusOverlay = {
        vm,
        isOpen: false,
        opener: null,
        keepsFocus,
        focusInside: () => tryFocus(getInitialFocus(vm)) || tryFocus(vm.$el),
    }
    let losesFocus = false
    let isRepeated = false
    let root: Node | null = null

    const remove = () => {
        const index = overlays.indexOf(overlay)
        if (index >= 0) overlays.splice(index, 1)
    }

    const findOpener = (): Opener | null => {
        const element = getFocused()
        const { returned, waiting } = state
        isRepeated = false
        // A page that `<keep-alive>` hides can keep its loading open for long
        const isWaiting = !!waiting && state.loadings.some(isShown)
        if (!isWaiting) state.waiting = undefined
        else if (!element || isInside(waiting.root, element)) {
            state.waiting = undefined
            return waiting.opener
        }
        if (!element) return null
        // An app can open an overlay when a field gets the focus. Returning it would open it again.
        const eventType = window.event?.type
        if (eventType === 'focus' || eventType === 'focusin') return null
        // That can't be seen if the app waits before it opens it, or moves the focus itself. But then
        // the user presses nothing in between. Another overlay may do that once, because apps also
        // show a message after the user has confirmed something.
        if (returned?.element === element) {
            if (returned.vm === vm || returned.isRepeated) return null
            isRepeated = true
        }
        const within = [...overlays].reverse().find((item) => isInside(item.vm.$el, element))
        return { element, within, fallback: within?.opener ?? null }
    }

    const onOpen = () => {
        losesFocus = false
        overlay.opener = findOpener()
        overlay.isOpen = true
        remove()
        overlays.push(overlay)
    }
    // Before Vue updates the page, which can remove the focused element
    const onClose = () => {
        overlay.isOpen = false
        if (!hasPage()) return
        root = vm.$el
        const focused = getFocused()
        losesFocus = focused
            ? isInside(root, focused)
            : // not connected on a page that `<keep-alive>` hides
              !!root?.isConnected && coversPage()
    }
    const afterUpdate = () => {
        if (overlay.isOpen) return
        const above = overlays.slice(overlays.indexOf(overlay) + 1)
        remove()
        const closed = { root, opener: overlay.opener, above }
        root = null
        overlay.opener = null
        if (!losesFocus || !hasPage()) return
        losesFocus = false
        const focused = getFocused()
        if (focused && !isInside(closed.root, focused)) return
        const isLoading = state.loadings.some(
            // one inside of this overlay goes away with it
            (loading) => isShown(loading) && !isInside(closed.root, loading.$el),
        )
        if (isLoading) state.waiting = closed
        else focusOpener(closed, vm, isRepeated)
    }

    vm.$watch(isOpen, (value: boolean) => (value ? onOpen() : overlay.isOpen && onClose()), {
        immediate: true,
        flush: 'sync',
    })
    vm.$watch(isOpen, afterUpdate, { flush: 'post' })
    // An app can also remove it while it is open, and Vue then stops the watchers
    onBeforeUnmount(() => {
        if (overlay.isOpen) onClose()
    }, vm.$)
    onUnmounted(afterUpdate, vm.$)
}

/**
 * For a loading that covers the page: an overlay that closes below it returns the focus only once
 * the loading is gone, so that a key press doesn't use the page behind it. Call it once, in
 * `created()`. Does nothing on a server.
 *
 * @param isOpen - Has to be reactive.
 */
export function delayFocusReturn(vm: OverlayInstance, isOpen: () => boolean) {
    if (!hasPage()) return
    const state = getState()
    const { loadings } = state

    const remove = () => {
        const index = loadings.indexOf(vm)
        if (index >= 0) loadings.splice(index, 1)
    }
    const afterClose = () => {
        remove()
        const { waiting } = state
        if (!waiting || !hasPage() || loadings.some(isShown)) return
        state.waiting = undefined
        const focused = getFocused()
        if (!focused || isInside(waiting.root, focused)) focusOpener(waiting, vm, false)
    }

    vm.$watch(
        isOpen,
        (value: boolean) => {
            if (!value) return
            remove()
            loadings.push(vm)
        },
        { immediate: true, flush: 'sync' },
    )
    vm.$watch(isOpen, (value: boolean) => value || afterClose(), { flush: 'post' })
    onUnmounted(afterClose, vm.$)
}
