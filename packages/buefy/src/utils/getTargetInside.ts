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
    return path
        .filter(isNode)
        .find((node) => elements.some((element) => element === node || element?.contains(node)))
}
