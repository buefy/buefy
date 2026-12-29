import { onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { isInside } from './menuTriggers'

// without $emit, which has another type in each component
type OverlayInstance = Pick<ComponentPublicInstance, '$' | '$el' | '$watch'>

interface OpenOverlay {
    vm: OverlayInstance
    /**
     * On a page that `<keep-alive>` hides. It keeps its place in the order until the page returns.
     * {@link isOnScreen} finds this out too, but not in jsdom and in browsers from before 2024.
     */
    isHidden: boolean
    /** Older copies call it without an argument. */
    handlesEscape: (isKeydown?: boolean) => boolean
    /** What the user sees, if that isn't the root: a menu can be in the body. */
    getElement?: () => Element | undefined
    /** It closes with the `keydown` of Escape. All others close with the `keyup`. */
    closesOnKeydown?: boolean
    /** Not there if a version before 3.6 added the overlay. */
    isPartOfPage?: () => boolean
    /** Only for what is below the others, however late it opened. Not there before 3.6. */
    yieldsTo?: (other: OverlayInstance) => boolean
    /** Only for menus. Not there before 3.6. */
    close?: () => void
}

interface OpenOverlaysState {
    /** In the order in which they were opened. The last one is on top. */
    overlays: OpenOverlay[]
    /** Which overlay each key press belongs to. */
    escapeTargets: WeakMap<object, OpenOverlay>
    /** Ends `trackPresses()`, which runs at most once, maybe from another copy. */
    stopTracking?: () => void
    /** Who the key that is down belongs to, if its `keydown` already decided that. */
    pressTarget?: OpenOverlay
    /** Where the focus was when Escape went down the last time. */
    pressPath?: EventTarget[]
}

/** Gets the presses of Escape that no overlay may react to. */
const NOBODY = { isHidden: true, handlesEscape: () => false } as unknown as OpenOverlay

// The state lives on the document, not in this module: each component's UMD bundle includes its
// own copy of this module, and a modal has to know about a dialog from another bundle. Copies of
// different versions can meet on one page, so only add to this state, and don't rename its parts.
const STATE_KEY = Symbol.for('buefy.openOverlays')

function getState(): OpenOverlaysState {
    const holder = document as Document & { [STATE_KEY]?: OpenOverlaysState }
    return (holder[STATE_KEY] ??= { overlays: [], escapeTargets: new WeakMap() })
}

const isEscape = ({ key }: KeyboardEvent) => key === 'Escape' || key === 'Esc'

/** Whether a key belongs to an input method, for example Escape to discard Japanese text. */
export const isComposing = (event: KeyboardEvent) =>
    // Safari ends the composition before this event, and only leaves the old code 229
    event.isComposing || event.keyCode === 229

/**
 * Connects the `keydown` and the `keyup` of a press of Escape, so that one press closes only one
 * thing: an Autocomplete closes with the first event, and the modal around it with the second
 * (#4709).
 *
 * @remarks
 * It captures on the window, to decide before any component gets the event. A component that
 * overrides `keyPress()` and doesn't ask could otherwise close first, and the next one too.
 */
function trackPresses() {
    const state = getState()
    if (state.stopTracking) return

    const onKeydown = (event: KeyboardEvent) => {
        if (isComposing(event)) state.pressTarget = NOBODY
        else if (!isEscape(event)) return
        // a key that is held down is still the same press
        else if (!event.repeat) state.pressTarget = undefined
        if (state.pressTarget) state.escapeTargets.set(event, state.pressTarget)
        if (isEscape(event) && !event.repeat) state.pressPath = event.composedPath()
    }
    const onKeyup = (event: KeyboardEvent) => {
        if (!isEscape(event)) return
        const target = isComposing(event) ? NOBODY : (state.pressTarget ?? findTarget(false))
        state.escapeTargets.set(event, target ?? NOBODY)
        state.pressTarget = undefined
        stopIfUnused()
    }
    window.addEventListener('keydown', onKeydown, { capture: true })
    window.addEventListener('keyup', onKeyup, { capture: true })
    state.stopTracking = () => {
        window.removeEventListener('keydown', onKeydown, { capture: true })
        window.removeEventListener('keyup', onKeyup, { capture: true })
        state.stopTracking = undefined
        state.pressTarget = undefined
        state.pressPath = undefined
    }
}

/** Stops listening once nothing is open, but not between the `keydown` and `keyup` of a press. */
function stopIfUnused() {
    // a test of an app can end first
    if (typeof document === 'undefined') return
    const { overlays, pressTarget, stopTracking } = getState()
    const isPressed = !!pressTarget && pressTarget !== NOBODY
    if (overlays.length === 0 && !isPressed) stopTracking?.()
}

/**
 * Keeps an overlay in the list of open overlays while it is open, so that Escape closes only the
 * one that was opened last (#4645).
 *
 * @remarks
 * Call it once, in `created()`. In `mounted()`, a modal inside of another one would come first,
 * because Vue mounts children before their parents. An overlay that `<keep-alive>` hides stays in
 * the list, but doesn't count until it returns. Unmounting removes it. Does nothing on a server.
 *
 * @param isOpen - Has to be reactive.
 * @param handlesEscape - Whether Escape stops at this overlay: because it closes, or because it
 * covers the page and has to stay open. Return `false` to leave Escape to the overlays below.
 * @param options.getElement - What the user sees, if that isn't the root of the component.
 * @param options.onKeydown - For an overlay that closes with the `keydown`. Gets each one that
 * reaches the document while it is open, because the focus can be anywhere.
 * @param options.isPartOfPage - Whether it lies in the page instead of above it. A click on it is
 * then a click on the page for {@link isClickAbove}.
 * @param options.yieldsTo - For a part of the page that Escape closes too, such as a navbar. The
 * overlays above it come first, even if they opened earlier. Return `false` for the one it is in.
 * @param options.close - For a menu, which {@link closeMenusInside} closes with this. It can stay open
 * if the app wants that and nothing of it is left on the page.
 */
export function trackOverlay(
    vm: OverlayInstance,
    isOpen: () => boolean,
    handlesEscape: () => boolean = () => true,
    options: {
        getElement?: () => Element | undefined
        onKeydown?: (event: KeyboardEvent) => void
        isPartOfPage?: () => boolean
        yieldsTo?: (other: OverlayInstance) => boolean
        close?: () => void
    } = {},
) {
    if (typeof window === 'undefined') return
    const { overlays } = getState()
    const { getElement, onKeydown, isPartOfPage, yieldsTo, close } = options
    const overlay: OpenOverlay = {
        vm,
        isHidden: false,
        // If it is still open at the `keyup`, it didn't want the key, so the next one gets it.
        handlesEscape: onKeydown ? (isKeydown) => !!isKeydown && handlesEscape() : handlesEscape,
        getElement,
        isPartOfPage,
        yieldsTo,
        close,
        closesOnKeydown: !!onKeydown,
    }
    const remove = () => {
        if (onKeydown) document.removeEventListener('keydown', onKeydown)
        const index = overlays.indexOf(overlay)
        if (index >= 0) overlays.splice(index, 1)
        stopIfUnused()
    }

    vm.$watch(
        isOpen,
        (value: boolean) => {
            remove()
            if (!value) return
            trackPresses()
            overlays.push(overlay)
            if (onKeydown) document.addEventListener('keydown', onKeydown)
        },
        // sync, because overlays opened in the same tick would otherwise be added in the order
        // in which they were created
        { immediate: true, flush: 'sync' },
    )
    onActivated(() => {
        overlay.isHidden = false
    }, vm.$)
    onDeactivated(() => {
        overlay.isHidden = true
    }, vm.$)
    onBeforeUnmount(remove, vm.$)
}

/**
 * Closes the open menus inside of an overlay whenever that closes. Call it once, in `created()`.
 *
 * @remarks
 * If the app closes the overlay, nothing else closes them: a menu in the body would stay on the
 * page, and any other would be open again with the overlay. Does nothing on a server.
 *
 * @param isOpen - Has to be reactive.
 */
export function closeMenusInside(vm: OverlayInstance, isOpen: () => boolean) {
    if (typeof window === 'undefined') return
    vm.$watch(
        isOpen,
        (value: boolean) => {
            // the tests of an app can have removed it
            if (value || typeof document === 'undefined') return
            // the last one first, as with Escape. Closing one removes it from the list
            ;[...getState().overlays]
                .reverse()
                .filter((item) => item.close && isInside(vm.$el, item.vm.$el))
                .forEach((item) => {
                    try {
                        item.close!()
                    } catch {
                        // One that an app has extended must not keep the others open. It reports
                        // the error itself with the next key press.
                    }
                })
        },
        // sync, because Vue may remove the menus with the next update
        { flush: 'sync' },
    )
}

/**
 * An open overlay can be invisible, for example in a tab that is not shown or in a modal that
 * closed without `destroy-on-hide`. It must not keep the ones that the user sees from closing.
 *
 * @returns `true` if the browser can't tell: jsdom and older ones don't have `checkVisibility()`,
 * and neither does the comment that Vue renders in place of a modal until it is shown.
 */
function isOnScreen({ vm, getElement }: OpenOverlay): boolean {
    const element: Element | undefined = getElement ? getElement() : vm.$el
    return element?.checkVisibility?.() !== false
}

/** An overlay that an app has extended can throw, which must not keep the others from closing. */
function wantsEscape(overlay: OpenOverlay, isKeydown: boolean): boolean {
    try {
        return overlay.handlesEscape(isKeydown)
    } catch {
        return false
    }
}

/**
 * The overlay that was opened last, of those that want Escape. One that yields comes after the
 * others, but before the one that it is in.
 */
function findTarget(isKeydown: boolean): OpenOverlay | undefined {
    const items = [...getState().overlays]
        .reverse()
        .filter((item) => !item.isHidden && wantsEscape(item, isKeydown) && isOnScreen(item))
    const top = items.find((item) => !item.yieldsTo)
    if (!top) return items[0]
    return items.find((item) => item.yieldsTo?.(top.vm) === false) ?? top
}

/**
 * Whether a press of Escape is meant for this overlay. The caller checks the key.
 *
 * @param event - The event itself, not a copy. Every open overlay listens to the same event, and
 * the first one that asks decides for all. The overlay below would otherwise be on top by the time
 * it asks, and close too.
 */
export function isEscapeTarget(vm: OverlayInstance, event: object): boolean {
    const state = getState()
    let target = state.escapeTargets.get(event)
    if (!target) {
        // A closed Autocomplete asks too, for the open list of another one. Tests of apps pass
        // objects without a type.
        const isKeydown =
            (event as Event).type === 'keydown' ||
            state.overlays.some((item) => item.vm === vm && item.closesOnKeydown)
        target = findTarget(isKeydown)
        if (target) state.escapeTargets.set(event, target)
    }
    if (target?.vm !== vm) return false
    // the `keyup` of this press must not close the overlay below
    if (target.closesOnKeydown) state.pressTarget = target
    return true
}

/**
 * Whether closing a menu with Escape takes the focus away, so that it has to go back to the
 * trigger.
 *
 * @remarks
 * The focus can already be gone at the `keyup`, for example if Escape also removed a text field in
 * the menu. It only counts as gone if nothing else on the page has it.
 */
export function losesFocus(menu: Element): boolean {
    // in a custom element, the document only knows that the focus is somewhere in there
    if (menu.contains((menu.getRootNode() as Document | ShadowRoot).activeElement)) return true
    const { activeElement, body } = document
    if (activeElement && activeElement !== body) return false
    return !!getState().pressPath?.includes(menu)
}

/** The clicks in an overlay above, for each overlay that asks for them. */
const clicksAbove = new WeakMap<OverlayInstance, WeakSet<Event>>()

/**
 * Lets {@link isClickAbove} work for this overlay. Call it once, in `created()`. Does nothing on a
 * server.
 */
export function trackClicks(vm: OverlayInstance) {
    if (typeof window === 'undefined') return
    const { overlays } = getState()
    const clicks = new WeakSet<Event>()
    clicksAbove.set(vm, clicks)
    // Before any other listener: the click can close the modal that it is in, which is then no
    // longer in the list, or on the page, when the click reaches the document
    const onClick = (event: Event) => {
        // of a custom element, `event.target` is only the outer element
        const target = event.composedPath()[0] as Node
        const isAbove = overlays
            .slice(overlays.findIndex((item) => item.vm === vm) + 1)
            .some((item) => !item.isPartOfPage?.() && isInside(item.vm.$el, target))
        if (isAbove) clicks.add(event)
    }
    window.addEventListener('click', onClick, true)
    onBeforeUnmount(() => {
        // the tests of an app can have removed it
        if (typeof window !== 'undefined') window.removeEventListener('click', onClick, true)
    }, vm.$)
}

/**
 * Whether a click is in an overlay that opened after this one, so it isn't a click on the page
 * (#4681).
 *
 * @param event - The event itself, not a copy.
 */
export function isClickAbove(vm: OverlayInstance, event: Event): boolean {
    return clicksAbove.get(vm)?.has(event) ?? false
}
