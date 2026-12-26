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
}

interface OpenOverlaysState {
    /** In the order in which they were opened. The last one is on top. */
    overlays: OpenOverlay[]
    /** Which overlay each key press belongs to. */
    escapeTargets: WeakMap<object, OpenOverlay>
}

// The state lives on the document, not in this module: each component's UMD bundle includes its
// own copy of this module, and a modal has to know about a dialog from another bundle. Copies of
// different versions can meet on one page, so only add to this state, and don't rename its parts.
const STATE_KEY = Symbol.for('buefy.openOverlays')

function getState(): OpenOverlaysState {
    const holder = document as Document & { [STATE_KEY]?: OpenOverlaysState }
    return (holder[STATE_KEY] ??= { overlays: [], escapeTargets: new WeakMap() })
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
 */
export function trackOverlay(
    vm: OverlayInstance,
    isOpen: () => boolean,
    handlesEscape: () => boolean = () => true,
) {
    if (typeof window === 'undefined') return
    const { overlays } = getState()
    const overlay: OpenOverlay = { vm, isHidden: false, handlesEscape }
    const remove = () => {
        const index = overlays.indexOf(overlay)
        if (index >= 0) overlays.splice(index, 1)
    }

    vm.$watch(
        isOpen,
        (value: boolean) => {
            remove()
            if (value) overlays.push(overlay)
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
function isOnScreen({ vm }: OpenOverlay): boolean {
    return vm.$el?.checkVisibility?.() !== false
}

/**
 * Whether a press of Escape is meant for this overlay. The caller checks the key.
 *
 * @param event - The event itself, not a copy. Every open overlay listens to the same event, and
 * the first one that asks decides for all. The overlay below would otherwise be on top by the time
 * it asks, and close too.
 */
export function isEscapeTarget(vm: OverlayInstance, event: object): boolean {
    const { overlays, escapeTargets } = getState()
    let target = escapeTargets.get(event)
    if (!target) {
        target = [...overlays]
            .reverse()
            .find((item) => !item.isHidden && item.handlesEscape() && isOnScreen(item))
        if (target) escapeTargets.set(event, target)
    }
    return target?.vm === vm
}
