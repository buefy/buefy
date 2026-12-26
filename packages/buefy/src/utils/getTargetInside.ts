/** Where the content of an element in the body was before `createAbsoluteElement()` moved it. */
const origins = new WeakMap<Node, Node>()

/** What `getPath()` found before the listeners of the app ran, per event. */
const paths = new WeakMap<Event, Node[]>()

/**
 * Lets `getTargetInside()` find the way back from an element in the body.
 *
 * @remarks
 * The listener of an app can remove the origin, for example the row of a list with its menu. Vue
 * does that before the document gets the click, so the way back is stored before.
 */
export function setOrigin(bodyElement: Element, origin: Node) {
    origins.set(bodyElement, origin)
    bodyElement.addEventListener('click', (event) => paths.set(event, getPath(event)), {
        capture: true,
    })
}

/** The path of an event, and after it the nodes around the origins of the menus in it. */
function getPath(event: Event): Node[] {
    let path = event.composedPath?.() ?? []
    // Tests of apps pass events to a component that were never dispatched, or that aren't real
    if (path.length === 0 && event.target) path = [event.target]
    // The path ends with the window, which `contains()` doesn't accept. `instanceof Node` would be
    // false for elements of another frame.
    const isNode = (target: EventTarget): target is Node => 'nodeType' in target

    // The loop also gets to the nodes that are added in it, and a set has each one only once
    const nodes = new Set(path.filter(isNode))
    for (const node of nodes) {
        let current: Node | null | undefined = origins.get(node)
        while (current) {
            nodes.add(current)
            const isShadowRoot: boolean = current.nodeType === Node.DOCUMENT_FRAGMENT_NODE
            // only there, because a link has a `host` too
            current = current.parentNode ?? (isShadowRoot ? (current as ShadowRoot).host : null)
        }
    }
    return [...nodes]
}

/**
 * The innermost target of an event that is in one of the elements, for example to close a menu
 * with a click outside of it.
 *
 * @remarks
 * `element.contains(event.target)` gives the wrong answer in two cases. If Buefy runs in a custom
 * element, `event.target` is that whole element for a listener on the document (#4686). And an
 * element that its own click removed, such as a "more" link, isn't in the menu anymore. The next
 * element around it that is still there is returned instead.
 *
 * A menu that is moved to the body still belongs to the menu it comes from, or a click in it
 * would close the menu around it (#4711).
 *
 * Call it directly in the listener. The path of an event is empty once all listeners have run.
 * It can't look into a closed shadow root: everything in there counts as outside.
 *
 * @param elements - Can contain empty ones, because a `ref` can be missing.
 * @returns `undefined` if the event was outside.
 */
export function getTargetInside(
    event: Event,
    elements: (Element | null | undefined)[],
): EventTarget | undefined {
    return (paths.get(event) ?? getPath(event)).find((node) =>
        elements.some((element) => element === node || element?.contains(node)),
    )
}
