import { onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

// without $emit, which has another type in each component
type OverlayInstance = Pick<ComponentPublicInstance, '$' | '$el' | '$watch'>

interface OpenOverlay {
    vm: OverlayInstance
    /** On a page that `<keep-alive>` hides. It keeps its place in the order until the page returns. */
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
 * because Vue mounts children before their parents. It follows `isOpen` and `<keep-alive>`, and
 * cleans up when the component is unmounted. Does nothing on a server.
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
        target = [...overlays].reverse().find((item) => !item.isHidden && item.handlesEscape())
        if (target) escapeTargets.set(event, target)
    }
    return target?.vm === vm
}
