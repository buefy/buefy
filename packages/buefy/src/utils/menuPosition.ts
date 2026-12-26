import type { CSSProperties } from 'vue'

/**
 * Whether a menu should open above its trigger: only if it doesn't fit below, and there is more
 * room above.
 *
 * @remarks
 * This looks at the room around the trigger, not at where the menu is now. A menu that was just
 * moved up is on the screen again, so asking the menu would send it back down at the next resize
 * (#4707).
 */
export function opensUpward(trigger: Element, menuHeight: number): boolean {
    const { top, bottom } = trigger.getBoundingClientRect()
    const roomBelow = window.innerHeight - bottom
    return menuHeight > roomBelow && top > roomBelow
}

/**
 * The style that puts a menu in the body next to its trigger.
 *
 * @remarks
 * The menu scrolls with the page, but nothing else moves it: `followTrigger()` tells when to call
 * this again. The menu has to be visible, or it has no size yet.
 *
 * @param side.upward - Above the trigger instead of below.
 * @param side.alignRight - The right edges line up instead of the left ones.
 */
export function getBodyPosition(
    trigger: Element,
    menu: Element,
    { upward = false, alignRight = false } = {},
) {
    const rect = trigger.getBoundingClientRect()
    const top = rect.top + window.scrollY + (upward ? -menu.clientHeight : trigger.clientHeight)
    const left =
        rect.left + window.scrollX - (alignRight ? menu.clientWidth - trigger.clientWidth : 0)
    return { position: 'absolute' as const, top: `${top}px`, left: `${left}px`, zIndex: '99' }
}

/**
 * Keeps the current style object if the next one says the same. Vue would render the whole menu
 * for a new object, for each frame while the user scrolls.
 */
export function reuseStyle(current: CSSProperties, next: CSSProperties): CSSProperties {
    const names = Object.keys(next) as (keyof CSSProperties)[]
    return names.every((name) => current[name] === next[name]) ? current : next
}

/**
 * Places a menu whose size, or whose trigger's size, has just changed.
 *
 * @remarks
 * Another width would change an observed size again, which the browser reports as a
 * "ResizeObserver loop" error of the page. The menu gets the right width when it is placed the
 * next time (#4707).
 */
export function placeWithSameWidth(component: {
    style: CSSProperties
    updateAppendToBody: () => void
}) {
    const { width, maxWidth } = component.style
    component.updateAppendToBody()
    Object.assign(component.style, { width, maxWidth })
}

/** What to do when something that decides the place of an open menu changes. */
interface FollowHandlers {
    /** The window has another size. */
    onResize?: () => void
    /** The page or any container on it scrolls. */
    onScroll?: () => void
    /** The trigger or the menu has another size. Also called once at the start. */
    onSizeChange?: () => void
}

/** Ends `followTrigger()`, per menu. Not in `data()`, which is public. */
const followed = new WeakMap<Element, () => void>()

/**
 * Tells an open menu when to move, until `stopFollowing()`. Call it only for open menus, so that
 * the closed ones on a page cost nothing (#4708).
 */
export function followTrigger(
    trigger: Element,
    menu: Element,
    { onResize, onScroll, onSizeChange }: FollowHandlers,
) {
    stopFollowing(menu)
    const cleanups: (() => void)[] = []

    // A trigger on a hidden part of the page is nowhere, so the menu would jump to the corner
    const isHidden = () => {
        const { width, height } = trigger.getBoundingClientRect()
        return width === 0 && height === 0
    }

    if (onResize) {
        const listener = () => {
            if (!isHidden()) onResize()
        }
        window.addEventListener('resize', listener)
        cleanups.push(() => window.removeEventListener('resize', listener))
    }

    if (onScroll) {
        const listener = ({ target }: Event) => {
            // the list of the menu itself
            if (target instanceof Node && menu.contains(target)) return
            if (!isHidden()) onScroll()
        }
        // scroll events don't bubble, so they have to be captured
        getScrollTargets(trigger).forEach((target) => {
            target.addEventListener('scroll', listener, { capture: true, passive: true })
            cleanups.push(() => target.removeEventListener('scroll', listener, { capture: true }))
        })
    }

    // missing in jsdom, where nothing has a size
    if (onSizeChange && typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => {
            if (!isHidden()) onSizeChange()
        })
        observer.observe(trigger)
        observer.observe(menu)
        cleanups.push(() => observer.disconnect())
    }

    followed.set(menu, () => cleanups.forEach((cleanup) => cleanup()))
}

/** Removes everything that `followTrigger()` added for this menu. */
export function stopFollowing(menu: Element | undefined) {
    if (!menu) return
    followed.get(menu)?.()
    followed.delete(menu)
}

/**
 * The window, and each shadow root around the trigger: a scroll event doesn't leave its shadow
 * root, so the window misses containers inside of custom elements.
 */
function getScrollTargets(trigger: Element): EventTarget[] {
    const targets: EventTarget[] = [window]
    let node: Node | null = trigger
    while (node) {
        if (node instanceof ShadowRoot) {
            targets.push(node)
            node = node.host
        } else {
            node = (node as Element).assignedSlot ?? node.parentNode
        }
    }
    return targets
}
