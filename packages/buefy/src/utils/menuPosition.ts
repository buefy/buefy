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
 * The menu scrolls with the page, but nothing else moves it. Call this again when the trigger
 * moves, or when the size of a menu above it changes. The menu has to be visible, or it has no
 * size yet.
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
