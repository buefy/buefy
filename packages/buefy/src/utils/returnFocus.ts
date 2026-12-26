import type { ComponentPublicInstance } from 'vue'

import { losesFocus } from './openOverlays'

/** What this needs of a Dropdown. */
type DropdownWithFocus = Pick<ComponentPublicInstance, '$refs'> & {
    triggers: string[]
    timeOutID2?: ReturnType<typeof setTimeout>
}

/** What had the focus when a context menu opened. Not in `data()`, which is public. */
const contextOrigins = new WeakMap<Element, Element | null>()

/** What gets the focus in a trigger: what the slot has for that, or else the trigger itself. */
export const getFocusTarget = (trigger: HTMLElement) =>
    trigger.querySelector<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]',
    ) ?? trigger

/** Call it when a right click opens the menu, and `forgetContextOrigin()` when the menu closes. */
export function setContextOrigin(trigger: Element) {
    const { activeElement } = trigger.getRootNode() as Document | ShadowRoot
    contextOrigins.set(trigger, activeElement)
}

export function forgetContextOrigin(trigger: Element | undefined) {
    if (trigger) contextOrigins.delete(trigger)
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
 */
export function returnFocus(dropdown: DropdownWithFocus) {
    const { trigger, dropdownMenu } = dropdown.$refs as Record<string, HTMLElement | undefined>
    if (!trigger || !dropdownMenu || !losesFocus(dropdownMenu)) return
    const { triggers } = dropdown
    const isContextMenu =
        contextOrigins.has(trigger) || (triggers.length === 1 && triggers[0] === 'contextmenu')
    if (isContextMenu) {
        const origin = contextOrigins.get(trigger) as HTMLElement | null | undefined
        if (origin && trigger.contains(origin)) origin.focus({ preventScroll: true })
    } else {
        getFocusTarget(trigger).focus()
    }
    // of the trigger that opens with the focus
    clearTimeout(dropdown.timeOutID2)
}
