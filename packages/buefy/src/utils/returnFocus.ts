import type { ComponentPublicInstance } from 'vue'

import { getFocusTarget } from './menuTriggers'
import { losesFocus } from './openOverlays'

/** What this needs of a Dropdown. */
type DropdownWithFocus = Pick<ComponentPublicInstance, '$refs'> & {
    triggers: string[]
    timeOutID2?: ReturnType<typeof setTimeout>
}

/** What had the focus when a context menu opened. Not in `data()`, which is public. */
const contextOrigins = new WeakMap<Element, Element | null>()

/**
 * The same, for a menu that has closed and didn't open again. A dialog that one of its items opened
 * returns the focus there.
 */
const closedOrigins = new WeakMap<Element, HTMLElement>()

/** Call it when a right click opens the menu, and `forgetContextOrigin()` when the menu closes. */
export function setContextOrigin(trigger: Element) {
    const { activeElement } = trigger.getRootNode() as Document | ShadowRoot
    contextOrigins.set(trigger, activeElement)
}

export function forgetContextOrigin(trigger: Element | undefined) {
    if (!trigger) return
    const origin = getContextOrigin(trigger)
    if (origin) closedOrigins.set(trigger, origin)
    contextOrigins.delete(trigger)
}

/** Call it when the menu opens, because something else than a right click can open it this time. */
export function forgetClosedOrigin(trigger: Element | undefined) {
    if (trigger) closedOrigins.delete(trigger)
}

/** Like `getContextOrigin()`, but for a menu that has closed. */
export function getClosedOrigin(trigger: Element | undefined): HTMLElement | undefined {
    if (!trigger) return undefined
    const origin = closedOrigins.get(trigger)
    return origin && trigger.contains(origin) ? origin : undefined
}

/** What had the focus in the trigger when a context menu opened, if it is still there. */
export function getContextOrigin(trigger: Element): HTMLElement | undefined {
    const origin = contextOrigins.get(trigger) as HTMLElement | null | undefined
    return origin && trigger.contains(origin) ? origin : undefined
}

const isContextMenu = (trigger: Element, triggers: string[]) =>
    contextOrigins.has(trigger) || (triggers.length === 1 && triggers[0] === 'contextmenu')

/**
 * What gets the focus when the menu can't have it anymore.
 *
 * @remarks
 * The trigger of a context menu can be a large part of the page. Its first link would scroll the
 * page to the top, so only what had the focus before gets it back.
 */
export function getReturnTarget({ $refs, triggers }: DropdownWithFocus): HTMLElement | undefined {
    const trigger = $refs.trigger as HTMLElement | undefined
    if (!trigger) return undefined
    return isContextMenu(trigger, triggers) ? getContextOrigin(trigger) : getFocusTarget(trigger)
}

/**
 * Moves the focus from a menu that Escape is about to close back to its trigger (#4709).
 *
 * @remarks
 * Call it before closing: a trigger can open the menu when it gets the focus, which does nothing
 * while the menu is still open.
 *
 * The trigger of a context menu can be a large part of the page. Its first link would scroll the
 * page to the top, so only what had the focus before gets it back.
 *
 * @param opensKeyboard - Whether a text field would open the keyboard on the screen, as it does after
 * a touch. The element around the field gets the focus then, so that it still doesn't get lost.
 * @returns Whether the menu had the focus.
 */
export function returnFocus(dropdown: DropdownWithFocus, opensKeyboard = false): boolean {
    const { trigger, dropdownMenu } = dropdown.$refs as Record<string, HTMLElement | undefined>
    if (!trigger || !dropdownMenu || !losesFocus(dropdownMenu)) return false
    if (isContextMenu(trigger, dropdown.triggers)) {
        getContextOrigin(trigger)?.focus({ preventScroll: true })
    } else {
        const target = getFocusTarget(trigger)
        ;(opensKeyboard && target.matches(':read-write') ? trigger : target).focus()
    }
    // of the trigger that opens with the focus
    clearTimeout(dropdown.timeOutID2)
    return true
}
