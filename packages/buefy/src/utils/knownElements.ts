import { onMounted, onUpdated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

/**
 * - `control`: the root of an input, a select, a button and so on
 * - `item`: an item of a dropdown
 * - `menu`: what opens, of a dropdown or an autocomplete
 * - `modal`: the root of a modal or a dialog
 * - `remove`: the button that removes a tag
 * - `trigger`: what opens a dropdown
 */
type ElementKind = 'control' | 'item' | 'menu' | 'modal' | 'remove' | 'trigger'

interface KnownElement {
    kind: ElementKind
    /** Only for items: whether the link inside gets the focus, and not the item. */
    hasLink?: () => boolean
    /** Only for items: whether it has the selected value. */
    isActive?: () => boolean
}

// On the document, because each component's UMD bundle has its own copy of this module, like the
// state of `openOverlays.ts`. Only add to it, and don't rename its parts.
const STATE_KEY = Symbol.for('buefy.knownElements')

function getElements(): WeakMap<Element, KnownElement> {
    const holder = document as Document & { [STATE_KEY]?: WeakMap<Element, KnownElement> }
    return (holder[STATE_KEY] ??= new WeakMap())
}

/**
 * Lets other components find an element without its class, which is only there for the look. Call it
 * once, in `created()`. Does nothing on a server.
 *
 * @remarks
 * It isn't an attribute, because that would change the HTML of every app.
 *
 * @param getElement - For an element that isn't the root.
 */
export function trackElement(
    vm: Pick<ComponentPublicInstance, '$' | '$el'>,
    known: KnownElement,
    getElement: () => unknown = () => vm.$el,
) {
    const track = () => {
        // the tests of an app can have removed it
        if (typeof document === 'undefined') return
        const element = getElement() as Element | null | undefined
        if (element) getElements().set(element, known)
    }
    onMounted(track, vm.$)
    // an update can replace the element, for example if a button becomes a link
    onUpdated(track, vm.$)
}

/** What a component told about its element with {@link trackElement}. */
export function getKnown(element: Element, kind: ElementKind): KnownElement | undefined {
    const known = getElements().get(element)
    return known?.kind === kind ? known : undefined
}

/**
 * Whether it is such an element of Buefy, or one that an app has written itself with the classes.
 *
 * @param selector - Also finds the elements of older copies of Buefy, which aren't tracked.
 */
export const isKnown = (element: Element, kind: ElementKind, selector: string) =>
    !!getKnown(element, kind) || element.matches(selector)

/** Like `element.closest()`, for a condition that isn't a selector. */
export function findClosest(
    element: Element | null | undefined,
    matches: (element: Element) => boolean,
): Element | null {
    let current = element
    while (current && !matches(current)) current = current.parentElement
    return current ?? null
}
