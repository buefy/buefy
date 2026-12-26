import { onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

// without $emit, which has another type in each component
type OverlayInstance = Pick<ComponentPublicInstance, '$' | '$el' | '$watch'>

interface OpenOverlay {
    vm: OverlayInstance
    /**
     * On a page that `<keep-alive>` hides. It keeps its place in the order until the page returns.
     * {@link isOnScreen} finds this out too, but not in jsdom and in browsers from before 2024.
     */
    isHidden: boolean
    handlesEscape: () => boolean
    /** What the user sees, if that isn't the root: a menu can be in the body. */
    getElement?: () => Element | undefined
    /** It closes with the `keydown` of Escape. All others close with the `keyup`. */
    closesOnKeydown?: boolean
}

interface OpenOverlaysState {
    /** In the order in which they were opened. The last one is on top. */
    overlays: OpenOverlay[]
    /** Which overlay each key press belongs to. */
    escapeTargets: WeakMap<object, OpenOverlay>
    /** Ends `trackPresses()`, which runs at most once, maybe from another copy. */
    stopTracking?: () => void
    /** Set while a `keydown` looks for its overlay. */
    isKeydown?: boolean
    /** Who the key that is down belongs to, if its `keydown` already decided that. */
    pressTarget?: OpenOverlay
    /** Where the focus was when the key went down. */
    pressPath?: EventTarget[]
    /** The same for each `keyup`. */
    pressPaths?: WeakMap<object, EventTarget[]>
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
const isComposing = (event: KeyboardEvent) =>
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
    const pressPaths = (state.pressPaths ??= new WeakMap())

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
        if (state.pressPath) pressPaths.set(event, state.pressPath)
        state.pressTarget = undefined
        state.pressPath = undefined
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
 */
export function trackOverlay(
    vm: OverlayInstance,
    isOpen: () => boolean,
    handlesEscape: () => boolean = () => true,
    options: {
        getElement?: () => Element | undefined
        onKeydown?: (event: KeyboardEvent) => void
    } = {},
) {
    if (typeof window === 'undefined') return
    const state = getState()
    const { overlays } = state
    const { getElement, onKeydown } = options
    const overlay: OpenOverlay = {
        vm,
        isHidden: false,
        // If it is still open at the `keyup`, it didn't want the key, so the next one gets it.
        // This is a part of the function because older copies don't know `closesOnKeydown`.
        handlesEscape: onKeydown ? () => !!state.isKeydown && handlesEscape() : handlesEscape,
        getElement,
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

/** The overlay that was opened last, of those that want Escape. */
function findTarget(isKeydown: boolean): OpenOverlay | undefined {
    const state = getState()
    state.isKeydown = isKeydown
    const target = [...state.overlays]
        .reverse()
        .find((item) => !item.isHidden && item.handlesEscape() && isOnScreen(item))
    state.isKeydown = false
    return target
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
        const isKeydown = state.overlays.some((item) => item.vm === vm && item.closesOnKeydown)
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
export function losesFocus(menu: Element, event: object): boolean {
    // in a custom element, the document only knows that the focus is somewhere in there
    if (menu.contains((menu.getRootNode() as Document | ShadowRoot).activeElement)) return true
    const { activeElement, body } = document
    if (activeElement && activeElement !== body) return false
    return !!getState().pressPaths?.get(event)?.includes(menu)
}
