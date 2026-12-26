import type { DefineComponent } from 'vue'

import { hasFlag } from './helpers'
import { isSSR } from './ssr'
import type { InjectedChild } from './ProvideInjectTypes'

const items = 1
const sorted = 3

export const Items = items
export const Sorted = sorted

export type FeatureFlags = 0 | typeof Items | typeof Sorted

/* eslint-disable @typescript-eslint/no-empty-object-type */
// conditional data fields of ProviderParentMixin
export type ProviderParentMixinData<
    Flags extends FeatureFlags,
    Child extends InjectedChild,
    HasItems extends boolean = Flags extends typeof Items | typeof Sorted ? true : false,
    IsSorted extends boolean = Flags extends typeof Sorted ? true : false,
> = (HasItems extends true ? { childItems: Child[] } : {}) &
    (IsSorted extends true ? { nextIndex: number } : {})

// conditional computed fields of ProviderParentMixin
export type ProviderParentMixinComputed<
    Flags extends FeatureFlags,
    Child extends InjectedChild,
    IsSorted extends boolean = Flags extends typeof Sorted ? true : false,
> = IsSorted extends true ? { sortedItems(): Child[] } : {}

// conditional methods of ProviderParentMixin
export type ProviderParentMixinMethods<
    Flags extends FeatureFlags,
    Child extends InjectedChild,
    HasItems extends boolean = Flags extends typeof Items | typeof Sorted ? true : false,
    IsSorted extends boolean = Flags extends typeof Sorted ? true : false,
> = (HasItems extends true
    ? {
          _registerItem(item: Child): void
          _unregisterItem(item: Child): void
      }
    : {}) &
    (IsSorted extends true ? { _sortItems(): void } : {})

export type ProviderParentMixin<
    Flags extends FeatureFlags,
    Child extends InjectedChild,
> = DefineComponent<
    {}, // PropsOrPropOptions
    {}, // RawBindings
    ProviderParentMixinData<Flags, Child>, // D(ata)
    ProviderParentMixinComputed<Flags, Child>, // C(computed)
    ProviderParentMixinMethods<Flags, Child> // M(ethods)
>
/* eslint-enable @typescript-eslint/no-empty-object-type */

// Whether `a` comes after `b` in the document
function isAfter(a: InjectedChild, b: InjectedChild) {
    type WithEl = { $el?: Element | null }
    const aEl = (a as unknown as WithEl).$el ?? null
    const bEl = (b as unknown as WithEl).$el ?? null
    if (aEl == null || bEl == null) return false
    return (aEl.compareDocumentPosition(bEl) & Node.DOCUMENT_POSITION_PRECEDING) !== 0
}

/**
 * Numbers the items in the order of the list. Items with an `order` ignore it, as their
 * `index` is the `order` then.
 */
export function assignIndexes(items: InjectedChild[]) {
    items.forEach((item, i) => {
        item.dynamicIndex = i
    })
}

export default <
    Flags extends FeatureFlags = FeatureFlags,
    Child extends InjectedChild = InjectedChild,
>(
    itemName: string,
    flags?: Flags,
): ProviderParentMixin<Flags, Child> => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mixin: any = {
        provide() {
            return {
                ['b' + itemName]: this,
            }
        },
    }

    if (flags !== undefined && hasFlag(flags, items)) {
        mixin.data = function () {
            return {
                childItems: [] as Child[],
                ...(hasFlag(flags, sorted) ? { nextIndex: 0 } : {}),
            }
        }
        mixin.methods = {
            _registerItem(item: Child) {
                this.childItems.push(item)
                if (hasFlag(flags, sorted)) {
                    this._sortItems()
                    // also when already in order, as the new item has no index yet
                    assignIndexes(this.childItems)
                    this.nextIndex = this.childItems.length
                }
            },
            _unregisterItem(item: Child) {
                this.childItems = this.childItems.filter(
                    (i: Child) => i.uniqueValue !== item.uniqueValue,
                )
            },
        }

        if (hasFlag(flags, sorted)) {
            /*
             * Sort the items by DOM position. It changes nothing if they are in
             * order already, so an `updated` hook can call it.
             */
            mixin.methods._sortItems = function () {
                const items = this.childItems as Child[]
                if (isSSR || !items.some((item, i) => i > 0 && isAfter(items[i - 1], item))) return
                this.childItems = items
                    .slice()
                    .sort((a, b) => (isAfter(a, b) ? 1 : isAfter(b, a) ? -1 : 0))
                assignIndexes(this.childItems)
            }
            mixin.computed = {
                /*
                 * When items are added/removed sort them according to their position
                 */
                sortedItems() {
                    return this.childItems.slice().sort((i1: Child, i2: Child) => {
                        return i1.index - i2.index
                    })
                },
            }
        }
    }
    return mixin
}
