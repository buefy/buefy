import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'
import type { ITableColumn } from '../components/table/types'
import type { CssPartName } from './cssParts'
import type { TabbedChild } from './TabbedTypes'

/**
 * What `:class` takes. The same as `ClassValue` of Vue, which Vue only has since 3.5 and checks
 * since then.
 */
export type CssClasses = string | false | null | undefined | Record<string, unknown> | CssClasses[]

/** The parts that are the root of another component of Buefy. */
export type CssRootPartName =
    | 'field.group'
    | 'input.icon'
    | 'select.icon'
    | 'message.icon'
    | 'message.progress'
    | 'notification.icon'
    | 'notification.progress'
    | 'colorpicker.fields'
    | 'colorpicker.panel'
    | 'datepicker.navigation-icon'
    | 'datepicker.panel'
    | 'timepicker.fields'
    | 'timepicker.panel'
    | 'timepicker.select'
    | 'carousel.arrow'
    | 'carousel-list.arrow'
    | 'navbar.burger'
    | 'pagination.button'
    | 'pagination.icon'
    | 'steps.navigation-icon'
    | 'theme-switcher.icon'
    | 'tree.toggle-icon'
    | 'tree.icon'
    | 'tree.error-icon'
    | 'dialog.button'
    | 'dialog.icon'
    | 'rate.half-icon'
    | 'rate.icon'
    | 'table.mobile-sort-icon'
    | 'table.multi-sort-icon'
    | 'table.sort-icon'
    | 'table.toggle-icon'
    | 'taginput.autocomplete'

type Direction = 'previous' | 'next'
type StepChild = TabbedChild & { type?: unknown; clickable?: boolean }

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
    notices: 'top' | 'bottom'
    /** Whether it belongs to the button that cancels. */
    'snackbar.action': boolean
    /** Whether it is the button that cancels. */
    'snackbar.button': boolean
    'clockpicker.button': { unit: 'hour' | 'minute' | 'period'; selected: boolean }
    /** The classes of its states. */
    'clockpicker.number': { active: boolean; disabled: unknown }
    /** With the classes of its states, so that nothing finds them out twice. */
    'datepicker.day': { day: Date; classes: Record<string, unknown> }
    'datepicker.navigation-button': 'previous' | 'next'
    'datepicker.navigation-icon': 'previous' | 'next'
    'datepicker.month': { classes: Record<string, unknown>; hasEvent: boolean }
    /** An event, and the day or month that it is in. */
    'datepicker.event': { type: string; day: Date }
    /** Missing for the time. */
    'datetimepicker.item': 'left' | 'right' | undefined
    'timepicker.select': 'hour' | 'minute' | 'second' | 'period'
    'carousel.arrow': Direction
    /** Whether it is the one of the item that shows. */
    'carousel.indicator': boolean
    'carousel.indicator-mark': boolean
    'carousel-list.arrow': Direction
    /** Whether it is selected. */
    'carousel-list.slide': boolean
    'pagination.button': Direction | undefined
    'pagination.icon': Direction
    /** The step. */
    'steps.item': StepChild
    'steps.link': StepChild
    'steps.marker': StepChild
    'steps.details': StepChild
    'steps.title': StepChild
    'steps.navigation-button': Direction
    'steps.navigation-icon': Direction
    /** The tab. */
    'tabs.item': TabbedChild
    'tabs.link': TabbedChild
    /** Whether it is the element in the body. */
    tooltip: boolean
    'dialog.button': 'confirm' | 'cancel'
    'otpinput.cell': { filled: boolean; focused: boolean; selected: boolean }
    /** The class that says how much of the star is colored, or an empty text. */
    'rate.item': string
    'rate.icon': string
    'table.cell': ITableColumn
    /** Whether it is in the header. */
    'table.checkbox-cell': boolean
    'table.header-cell': ITableColumn
    'table.header-content': ITableColumn
    /** Whether the order is descending. */
    'table.mobile-sort-icon': boolean
    'table.multi-sort-icon': boolean
    'table.row': { selected: boolean; checked: boolean }
    'table.search-cell': ITableColumn
    'table.search-content': ITableColumn
    'table.sort-icon': ITableColumn
    'table.subheading-cell': ITableColumn
    'table.subheading-content': ITableColumn
    /** Whether the details are open. */
    'table.toggle-icon': boolean
}

/** The value of a `cssPart` prop, see {@link getRootPartAttrs}. */
export interface CssRootPart {
    name: CssRootPartName
    classes: unknown
    /** The component around it. */
    vm: object
    detail?: unknown
}

declare const onlyFromDefineCssAdapter: unique symbol

/**
 * An adapter for the `cssAdapter` option. Only `defineCssAdapter()` makes one, and only Buefy reads
 * what is in it.
 *
 * @public
 */
export interface CssAdapter {
    /** Only for TypeScript, so that nothing else fits, such as a plain function. */
    readonly [onlyFromDefineCssAdapter]: true
}

/** What is in a {@link CssAdapter}, and asks the function of the app. */
export interface CssAdapterRunner {
    (vm: object, part: CssPartName | CssRootPart, classes: unknown, detail: unknown): unknown
    isCssAdapter: true
}

type WithApp = Pick<ComponentPublicInstance, '$'>

/** The adapters of the `cssAdapter` option. `appConfig.ts` has made one list of them. */
export const getAdapters = ({ $ }: WithApp) =>
    (getConfig($.appContext).cssAdapter || []) as unknown as CssAdapterRunner[]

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
    ): CssClasses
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
): CssClasses {
    for (const adapter of getAdapters(this)) {
        const answer = adapter(this, name, classes, detail)
        if (answer) return [answer, appClass] as CssClasses
    }
    const own = typeof name === 'object' ? [classes, name.classes] : classes
    if (!appClass) return own as CssClasses
    const [first, ...others] = own as unknown[]
    return [first, appClass, others] as CssClasses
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
): { class: CssClasses } | { cssPart: CssRootPart } =>
    getAdapters(vm).length > 0
        ? { cssPart: { name, classes, vm, detail } }
        : { class: classes as CssClasses }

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
