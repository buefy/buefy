import type { ComponentInternalInstance } from 'vue'

import { assignIndexes } from './ProviderParentMixin'
import type { TabbedChild } from './TabbedTypes'
import { isSSR } from './ssr'

type Vm = { $: ComponentInternalInstance }
type Parent = {
    childItems: TabbedChild[]
    activeItem?: TabbedChild | null
    activateModelValue: () => void
}

/**
 * The items of a parent on a server. `active` is `undefined` until the list is final.
 */
type ServerItems = { items: TabbedChild[]; active?: TabbedChild | null }

/**
 * Keyed by component, so that requests share nothing, and outside of `data()`, to stay out
 * of the published types.
 */
const lists = new WeakMap<object, ServerItems>()

/**
 * Lets the items of a parent register on a server. Call it before they are created.
 *
 * @remarks
 * Only for a parent that renders its buttons in `BTabbedButtons`. An app can extend BTabs
 * with a template of its own that has the list below the items. The server would fill that
 * list, but it's empty when the browser takes over, which is a mismatch.
 */
export function openOnServer(parent: object | null | undefined) {
    if (isSSR && parent && !lists.has(parent)) lists.set(parent, { items: [] })
}

/**
 * Adds an item on a server, where `mounted()` never runs. Call it from `created()`.
 *
 * @remarks
 * In the browser, items have to register in `mounted()`, because their order comes from
 * their position in the document. On a server they are created in that order.
 */
export function registerOnServer(parent: object | '', item: TabbedChild) {
    const list = parent && lists.get(parent)
    // the buttons may have been rendered already, and content without a button is worse
    // than content that waits for the browser
    if (list && list.active === undefined) list.items.push(item)
}

/**
 * Hands the items to their parent, and activates one. Call it from `serverPrefetch()`.
 *
 * @remarks
 * Vue runs that after creating everything that doesn't wait for something itself, and
 * before rendering the component that has the hook. So the items are known by then, and
 * nothing that depends on them has been rendered.
 */
export function closeOnServer(parent: object | '' | null | undefined) {
    const list = parent && lists.get(parent)
    if (!list || list.active !== undefined) return
    const vm = parent as Parent
    // all at once: `_registerItem()` numbers all items again for each one
    assignIndexes(list.items)
    vm.childItems = list.items
    // an index means nothing before all items are there
    vm.activateModelValue()
    list.active = vm.activeItem ?? null
}

/**
 * The active item on a server, `null` if there is none, or `undefined` in the browser.
 *
 * @remarks
 * A server doesn't cache computed properties, so asking the parent would search all items
 * again for each item.
 */
export function activeOnServer(parent: object): TabbedChild | null | undefined {
    return lists.get(parent)?.active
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
