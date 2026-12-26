/** Where the content of an element in the body was before `createAbsoluteElement()` moved it. */
const origins = new WeakMap<Node, Node>()

/** Lets `getTargetInside()` find the way back from an element in the body. */
export function setOrigin(bodyElement: Element, origin: Node) {
    origins.set(bodyElement, origin)
}

/** The node and everything around it, also outside of a shadow root. */
function getAncestors(node: Node): Node[] {
    const nodes: Node[] = []
    for (let current: Node | null = node; current;) {
        nodes.push(current)
        current = current.parentNode ?? (current as Partial<ShadowRoot>).host ?? null
    }
    return nodes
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
    let path = event.composedPath?.() ?? []
    // Tests of apps pass events to a component that were never dispatched, or that aren't real
    if (path.length === 0 && event.target) path = [event.target]
    // The path ends with the window, which `contains()` doesn't accept. `instanceof Node` would be
    // false for elements of another frame.
    const isNode = (target: EventTarget): target is Node => 'nodeType' in target
    const isInside = (node: Node) =>
        elements.some((element) => element === node || element?.contains(node))

    let nodes = path.filter(isNode)
    // an app can move elements, so this must not run in a circle
    const visited = new Set<Node>()
    for (;;) {
        const target = nodes.find(isInside)
        if (target) return target
        const origin = nodes
            .map((node) => origins.get(node))
            .find((node) => node && !visited.has(node))
        if (!origin) return undefined
        visited.add(origin)
        nodes = getAncestors(origin)
    }
}
