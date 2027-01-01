import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'
import { cssHook } from './cssHook'
import type { CssAdapter, CssPartName, CssPartStates } from './cssParts'

/** A state as the components have it: a text or an object of classes is still one. */
type RawState<State> = {
    [Key in Exclude<keyof State, 'tone'>]: State[Key] extends boolean ? boolean : unknown
}

/** What `getPartState()` of a component returns. */
export type PartState<Name extends CssPartName> = RawState<CssPartStates[Name]>

/** A component that has parts. */
export type PartComponent = Pick<ComponentPublicInstance, '$'> & { getPartState: () => object }

/** The states of a part that are missing in `getPartState()`. */
type OwnState<Name extends CssPartName, Vm extends PartComponent> = Omit<
    PartState<Name>,
    keyof ReturnType<Vm['getPartState']>
>

/** The adapters of the `cssAdapter` option, or `undefined` if there is none. */
const getAdapters = ({ $ }: Pick<ComponentPublicInstance, '$'>): CssAdapter[] | undefined => {
    const { cssAdapter } = getConfig($.appContext)
    return cssAdapter ? cssHook.listOf?.(cssAdapter) : undefined
}

/** The parts that are the root of another component, and what that root is otherwise. */
interface InnerRoots {
    'field.group': 'field'
    'input.icon': 'icon'
    'select.icon': 'icon'
}

/** The value of a `cssPart` prop, see {@link getRootPartAttrs}. */
export interface CssRootPart {
    name: keyof InnerRoots
    classes: unknown
    state: object
}

/**
 * What {@link buefyClass} accepts. It has a name because API Extractor writes the type of a function
 * from another file wrong, which breaks the published types.
 */
export interface BuefyClass {
    <Name extends CssPartName, Vm extends PartComponent>(
        this: Vm,
        name: Name | CssRootPart,
        classes?: unknown,
        ...rest: object extends OwnState<Name, Vm>
            ? [ownState?: undefined, appClass?: unknown]
            : [ownState: OwnState<Name, Vm>, appClass?: unknown]
    ): unknown
}

/**
 * The classes of a part: those of the adapter, or else what Buefy has always used. Put it into the
 * `methods` of a component, and call it in a computed property for each part.
 *
 * @remarks
 * Only this file and `cssAnswer.ts` know about adapters. A component only names its parts, and says
 * which classes they have. `getPartState()` of the component tells an adapter what the component
 * knows, once for all its parts. Nothing calls it without one.
 *
 * A part is for one element, and every element with a class of Buefy needs one. Otherwise Bulma's
 * name stays there, without a style. Every class that depends on something needs a state that says
 * the same. `cssAdapter.parts.spec.ts` checks both.
 *
 * Leave classes that come from the app out of `classes`, and put them next to the result.
 *
 * @param name - A component with a `cssPart` prop passes that for its root if it is set.
 * @param classes - Used as they are without an adapter.
 * @param ownState - What is only about this part, and not in `getPartState()`.
 * @param appClass - Only for a class of the app that has always come after the first one of Buefy.
 * It has to stay there, because apps have the HTML in snapshots. `classes` has to be a list then.
 */
export const buefyClass: BuefyClass = function (
    this: PartComponent,
    name: CssPartName | CssRootPart,
    classes?: unknown,
    ownState?: object,
    appClass?: unknown,
): unknown {
    const adapters = getAdapters(this)
    if (adapters) return cssHook.answer!(adapters, this, name, classes, ownState, appClass)
    if (!appClass) return classes
    const [first, ...rest] = classes as unknown[]
    return [first, appClass, rest]
}

/**
 * The attributes for a component of Buefy whose root is a part of the component around it, such as
 * the icon in an input. That component needs a `cssPart` prop.
 *
 * @remarks
 * An adapter is asked once for each element, because two answers could contradict each other. So the
 * component inside asks, with the name of this part, and adds its own state.
 *
 * @param state - Only what the component inside doesn't know.
 */
export function getRootPartAttrs<Name extends keyof InnerRoots>(
    vm: Pick<ComponentPublicInstance, '$'>,
    name: Name,
    classes: unknown,
    state: RawState<Omit<CssPartStates[Name], keyof CssPartStates[InnerRoots[Name]]>>,
): { class: unknown } | { cssPart: CssRootPart } {
    return getAdapters(vm) ? { cssPart: { name, classes, state } } : { class: classes }
}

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
    const [first, second] = getAdapters(vm) ? [other, byClass] : [byClass, other]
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
    if (byRef && getAdapters(vm)) return byRef
    return root?.querySelector(byClass) ?? byRef
}
