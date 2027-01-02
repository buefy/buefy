import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'
import type { CssPartName } from './cssParts'

/** The parts that are the root of another component of Buefy. */
export type CssRootPartName = 'field.group' | 'input.icon' | 'select.icon'

/**
 * What the component says about one of several elements that are the same part, and nothing else
 * could know. `cssStates.ts` makes a state from it.
 */
export interface CssPartDetails {
    'input.icon': 'left' | 'right'
    'numberinput.control': 'plus' | 'minus'
    'numberinput.button': 'plus' | 'minus'
    /** Whether it is the element in the body. */
    dropdown: boolean
    /** Whether it is the element in the body. */
    autocomplete: boolean
    /** Whether it is highlighted. */
    'autocomplete.option': boolean
}

/** The value of a `cssPart` prop, see {@link getRootPartAttrs}. */
export interface CssRootPart {
    name: CssRootPartName
    classes: unknown
    /** The component around it. */
    vm: object
    detail?: unknown
}

/**
 * What `defineCssAdapter()` makes, for the `cssAdapter` option. Only Buefy calls it.
 *
 * @remarks
 * A function, because options that are objects are merged, and two adapters would mix.
 *
 * @public
 */
export interface DefinedCssAdapter {
    (vm: object, part: CssPartName | CssRootPart, classes: unknown, detail: unknown): unknown
    /** Nothing else works as the option, such as the function that an app passes to it. */
    isCssAdapter: true
}

type WithApp = Pick<ComponentPublicInstance, '$'>

/** The adapters of the `cssAdapter` option. */
export const getAdapters = ({ $ }: WithApp) =>
    ([] as unknown[])
        .concat(getConfig($.appContext).cssAdapter)
        // a list may have empty places, as `[isDark && darkAdapter, adapter]` has
        .filter((item): item is DefinedCssAdapter => !!(item as DefinedCssAdapter)?.isCssAdapter)

/**
 * What `buefyClass()` accepts. A part with a detail can't leave it out.
 *
 * @remarks
 * It has a name because API Extractor writes the type of a function from another file wrong, which
 * breaks the published types.
 */
export interface BuefyClass {
    <Name extends CssPartName>(
        this: WithApp,
        name: Name | CssRootPart,
        classes?: unknown,
        ...rest: Name extends keyof CssPartDetails
            ? [detail: CssPartDetails[Name], appClass?: unknown]
            : [detail?: undefined, appClass?: unknown]
    ): unknown
}

/**
 * The classes of a part: those of the first adapter that knows it, or else what Buefy has always
 * used. Put it into the `methods` of a component, and call it in a computed property for each part.
 *
 * @remarks
 * Only this file and `useBuefyClass()`, which is for components with a `setup()`, know that there
 * can be adapters. A component only names its parts, and says which classes they have.
 * `cssParts.ts` has the names and states, and `cssStates.ts` reads the states from the component.
 *
 * A part is for one element, and every element with a class of Buefy needs one. Otherwise Bulma's
 * name stays there, without a style. Every class that depends on something needs a state that says
 * the same. `cssAdapter.parts.spec.ts` checks both.
 *
 * Leave classes that come from the app out of `classes`, and put them next to the result.
 *
 * @param name - A component with a `cssPart` prop passes that for its root if it is set.
 * @param classes - Used as they are without an adapter.
 * @param detail - See {@link CssPartDetails}.
 * @param appClass - Only for a class of the app that has always come after the first one of Buefy.
 * It has to stay there, because apps have the HTML in snapshots. `classes` has to be a list then.
 */
export const buefyClass: BuefyClass = function (
    this: WithApp,
    name: CssPartName | CssRootPart,
    classes?: unknown,
    detail?: unknown,
    appClass?: unknown,
): unknown {
    for (const adapter of getAdapters(this)) {
        const answer = adapter(this, name, classes, detail)
        if (answer) return [answer, appClass]
    }
    if (typeof name === 'object') return [classes, name.classes]
    if (!appClass) return classes
    const [first, ...others] = classes as unknown[]
    return [first, appClass, others]
}

/**
 * The attributes for a component of Buefy whose root is a part of the component around it, such as
 * the icon in an input. That component needs a `cssPart` prop.
 *
 * @remarks
 * An adapter is asked once for each element, because two answers could contradict each other. So the
 * component inside asks, with the name of this part.
 */
export const getRootPartAttrs = <Name extends CssRootPartName>(
    vm: WithApp,
    name: Name,
    classes: unknown,
    ...[detail]: Name extends keyof CssPartDetails ? [detail: CssPartDetails[Name]] : []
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
    vm: WithApp,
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
