import type { ComponentInternalInstance } from 'vue'

import type { TabbedChild } from './TabbedTypes'
import { isSSR } from './ssr'

type Vm = { $: ComponentInternalInstance }
type Parent = {
    _registerItem?: (item: TabbedChild) => void
    activateModelValue?: () => void
}

/**
 * Parents on a server whose list of items is final. Keyed by component, so requests share
 * nothing, and outside of `data()`, to stay out of the published types.
 */
const closed = new WeakSet<object>()

/**
 * Items register in `mounted()`, which a server never runs. In the browser it has to stay
 * that way, because the order of the items comes from their position in the document. On a
 * server they are created in that order.
 */
export function registerOnServer(parent: Parent | '', item: TabbedChild) {
    // the buttons may have been rendered already, and content without a button is worse
    // than content that waits for the browser
    if (!isSSR || !parent || closed.has(parent)) return
    parent._registerItem?.(item)
}

/**
 * Call it from `serverPrefetch()`. Vue runs that after creating everything that doesn't
 * wait for something itself, and before rendering the component that has the hook. So the
 * items are known by then, and nothing that depends on them has been rendered.
 */
export function closeOnServer(parent: Parent | '' | null | undefined) {
    if (!isSSR || !parent || closed.has(parent)) return
    closed.add(parent)
    // an index means nothing before all items are there
    parent.activateModelValue?.()
}

const activeInHtml = new WeakMap<object, boolean>()

/**
 * An item that is hydrated can't know whether it's active: that can depend on items that
 * come after it. The server knew, so take it from its HTML. Only valid in `created()`.
 */
export function readActiveFromHtml(vm: Vm & { visible: boolean }) {
    const el = vm.$.vnode.el as Node | null
    // without a parent it's left over from an earlier use of the same vnode
    if (!el?.parentNode) return
    activeInHtml.set(
        vm,
        // with `destroy-on-hide` there is only a comment
        el instanceof HTMLElement &&
            // an invisible item is hidden when it's active too
            (vm.visible ? el.style.display !== 'none' : el.getAttribute('tabindex') === '0'),
    )
}

/** Whether the server rendered this item as the active one, or `undefined` if it didn't render it. */
export function wasActiveInHtml(vm: object): boolean | undefined {
    return activeInHtml.get(vm)
}
