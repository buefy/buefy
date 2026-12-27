import { onActivated, onBeforeUnmount, onDeactivated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { isUnmounting } from './unmountGuard'

/**
 * Calls `keyPress()` of an overlay for each key on the page, because the focus can be anywhere.
 *
 * @remarks
 * Call it once, in `created()`. It stops while `<keep-alive>` hides the page, and when the
 * component is unmounted, which has to call `markUnmounting()`. Does nothing on a server.
 */
export function listenForKeys(
    vm: Pick<ComponentPublicInstance, '$'> & { keyPress: (event: KeyboardEvent) => void },
) {
    if (typeof window === 'undefined') return
    // the same function each time, so that adding it again does nothing
    const { keyPress } = vm
    const add = () => document.addEventListener('keyup', keyPress)
    const remove = () => {
        // the tests of an app can have removed it
        if (typeof window !== 'undefined') document.removeEventListener('keyup', keyPress)
    }

    add()
    onActivated(() => {
        // it also runs after beforeUnmount() when a parent removes the component while the page
        // returns
        if (!isUnmounting(vm)) add()
    }, vm.$)
    onDeactivated(remove, vm.$)
    onBeforeUnmount(remove, vm.$)
}

/**
 * Moves an overlay to the end of its container, so that it covers what is there. Call it again when
 * it opens again or when its page returns, to cover what was added since.
 *
 * @param container - An element or a selector. If it is empty or matches nothing, it is the body.
 * @returns the element that it is in now
 */
export function moveToEnd(el: Element, container?: Element | string | null): Element {
    const isSelector = typeof container === 'string' && container !== ''
    const parent = (isSelector ? document.querySelector(container) : container) || document.body
    parent.appendChild(el)
    return parent
}

/**
 * Takes an overlay that {@link moveToEnd} moved off the page, when `<keep-alive>` hides its page.
 * Vue only moves the page itself.
 */
export function moveOffPage(el: Element) {
    // Vue needs a parent element for updates
    document.createElement('div').appendChild(el)
}
