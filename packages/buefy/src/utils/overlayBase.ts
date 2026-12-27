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
