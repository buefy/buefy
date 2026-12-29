interface Menu {
    isOpen: () => boolean
    getTrigger: () => Element | undefined
    returnsFocus: () => boolean
    getOrigin: () => HTMLElement | undefined
}

// On the document, because each component's UMD bundle has its own copy of this module, like the
// state of `openOverlays.ts`. Only add to it, and don't rename its parts.
const STATE_KEY = Symbol.for('buefy.menuTriggers')

function getMenus(): WeakMap<Node, Menu> {
    const holder = document as Document & { [STATE_KEY]?: WeakMap<Node, Menu> }
    return (holder[STATE_KEY] ??= new WeakMap())
}

/**
 * Lets an overlay find the trigger of a menu, which can be in the body (#4679).
 *
 * @param menu - Has to stay the same element.
 * @param options.returnsFocus - `false` if the trigger must not get the focus, for example because
 * that opens the menu.
 * @param options.getOrigin - What gets the focus instead of the trigger, for a closed context menu.
 */
export function setMenuTrigger(menu: Element, options: Menu) {
    getMenus().set(menu, options)
}

/** What gets the focus in a trigger: what the slot has for that, or else the trigger itself. */
export const getFocusTarget = (trigger: HTMLElement) =>
    trigger.querySelector<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]',
    ) ?? trigger

/** The element around a node. Leads out of custom elements, and from a menu to its trigger. */
function getParent(node: Node, menus: WeakMap<Node, Menu>): Node | null {
    const trigger = menus.get(node)?.getTrigger()
    if (trigger) return trigger
    // only there, because a link has a `host` too
    const isShadowRoot = node.nodeType === Node.DOCUMENT_FRAGMENT_NODE
    return node.parentNode ?? (isShadowRoot ? ((node as ShadowRoot).host ?? null) : null)
}

/**
 * Like `root.contains(node)`, but also if the node is in a custom element inside of the root, or in
 * a menu that belongs to the root and is in the body.
 */
export function isInside(root: Node | null, node: Node | null): boolean {
    const menus = getMenus()
    for (let current = node; current; current = getParent(current, menus)) {
        if (current === root) return true
    }
    return false
}

/**
 * What can have the focus instead of an element in a menu that has closed since.
 *
 * @returns The element itself if it isn't in a closed menu, and `null` if nothing should get the
 * focus.
 */
export function getVisibleOrigin(element: HTMLElement): HTMLElement | null {
    const menus = getMenus()
    let origin: HTMLElement | null = element
    // up to the outermost closed menu, because the triggers inside of it are hidden too
    for (let current: Node | null = element; current; current = getParent(current, menus)) {
        const menu = menus.get(current)
        if (!menu || menu.isOpen()) continue
        const trigger = menu.getTrigger() as HTMLElement | undefined
        origin =
            menu.getOrigin() ?? (trigger && menu.returnsFocus() ? getFocusTarget(trigger) : null)
    }
    return origin
}
