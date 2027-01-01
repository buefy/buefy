import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'
import type { CssPartName } from './cssParts'

/** The value of a `cssPart` prop, see {@link getRootPartAttrs}. */
export interface CssRootPart {
    name: CssPartName
    classes: unknown
    /** The component around it. */
    vm: unknown
    detail?: string
}

/**
 * What `defineCssAdapter()` makes. Only Buefy calls it. A function and not an object, because
 * options are merged deeply.
 *
 * @public
 */
export type DefinedCssAdapter = (
    vm: unknown,
    part: CssPartName | CssRootPart,
    classes: unknown,
    detail: unknown,
) => unknown

/** The adapters of the `cssAdapter` option, or `undefined` if there is none. */
const getAdapters = ({ $ }: Pick<ComponentPublicInstance, '$'>) => {
    const { cssAdapter } = getConfig($.appContext)
    return cssAdapter
        ? ([] as (DefinedCssAdapter | false | null | undefined)[])
              .concat(cssAdapter)
              .filter(Boolean)
        : []
}

/** The classes of a part: those of the first adapter that knows it, or else those of Buefy. */
export function buefyClass(
    this: Pick<ComponentPublicInstance, '$'>,
    name: CssPartName | CssRootPart,
    classes?: unknown,
    detail?: unknown,
    appClass?: unknown,
): unknown {
    for (const adapter of getAdapters(this)) {
        const answer = (adapter as DefinedCssAdapter)(this, name, classes, detail)
        if (answer) return [answer, appClass]
    }
    // a root that is a part of the component around it keeps that one's classes too
    if (typeof name === 'object') return [classes, name.classes]
    if (!appClass) return classes
    const [first, ...rest] = classes as unknown[]
    return [first, appClass, rest]
}

/** The attributes for a component of Buefy whose root is a part of the component around it. */
export const getRootPartAttrs = (
    vm: Pick<ComponentPublicInstance, '$'>,
    name: CssPartName,
    classes: unknown,
    detail?: string,
): { class: unknown } | { cssPart: CssRootPart } =>
    getAdapters(vm).length > 0 ? { cssPart: { name, classes, vm, detail } } : { class: classes }

/**
 * The elements that a class of Buefy stands for, or else another selector, such as a role.
 *
 * @remarks
 * With an adapter, the other selector comes first, because the class can then be on another
 * element: Bootstrap also has a `dropdown-item` and a `dropdown-header`.
 */
export function findParts(
    vm: Pick<ComponentPublicInstance, '$'>,
    root: Element,
    byClass: string,
    other: string,
): NodeListOf<HTMLElement> {
    const [first, second] = getAdapters(vm).length > 0 ? [other, byClass] : [byClass, other]
    const found = root.querySelectorAll<HTMLElement>(first)
    return found.length > 0 ? found : root.querySelectorAll(second)
}

/**
 * The one element that a class of Buefy stands for, or else the one of a `ref`.
 *
 * @remarks
 * The class comes first, because a component that extends one of Buefy can have a template of its
 * own, where the `ref` is missing or means something else. With an adapter, the `ref` comes first,
 * because the class can then be on an element of the app, such as one in a slot.
 */
export function findPart(
    vm: Pick<ComponentPublicInstance, '$' | '$refs'>,
    root: Element | undefined,
    byClass: string,
    refName: string,
): Element | undefined {
    const byRef = vm.$refs[refName] as Element | undefined
    if (byRef && getAdapters(vm).length > 0) return byRef
    return root?.querySelector(byClass) ?? byRef
}
