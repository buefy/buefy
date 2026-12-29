import { Comment, Fragment, Static, Text } from 'vue'
import type { App, ComponentPublicInstance, VNode } from 'vue'

import { dateTimeFormat } from './intl'
import { separateIds } from './separateIds'
import { setOrigin } from './getTargetInside'

// `copyAppContext()` has to read this property, which `app.use(i18n)` of vue-i18n sets
declare module '@vue/runtime-core' {
    interface App {
        __VUE_I18N_SYMBOL__?: symbol
    }
}

/**
 * The props of a component as an object that can be filled in step by step.
 *
 * @remarks
 * For the exported types of props, such as `DialogProps`, which `DialogProgrammatic.open()`
 * takes. Every prop is optional and writable.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ExtractComponentProps<T> = T extends { new (...args: any[]): infer U }
    ? // `$props`, because `U extends ComponentPublicInstance<infer P>` doesn't match. It also
      // has `key`, `ref`, `class` and `style`
      U extends { $props: infer P }
        ? { -readonly [Key in keyof P]?: P[Key] }
        : Record<string, never>
    : Record<string, never>

/**
 * The `data()` of a component, with every field optional.
 *
 * @remarks
 * For tests that mount a component with only some of its data.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ExtractComponentData<T> = T extends { new (...args: any[]): infer U }
    ? // `$data`, because `U extends ComponentPublicInstance<infer D>` doesn't match
      U extends { $data: infer D }
        ? { [Key in keyof D]?: D[Key] }
        : Record<string, never>
    : Record<string, never>

/**
 * `Math.sign` for Internet Explorer, which Vue 3 doesn't support.
 *
 * @internal
 */
function signPoly(value: number): number {
    if (value < 0) return -1
    return value > 0 ? 1 : 0
}
/** `Math.sign`, with a fallback for browsers that lack it. New code can call `Math.sign`. */
export const sign = Math.sign || signPoly

/**
 * Tests the bit flags that a provider parent and its children are set up with, such as `sorted`.
 *
 * @returns `true` only if every bit of `flag` is set in `val`
 *
 * @internal
 */
export function hasFlag(val: number, flag: number): boolean {
    return (val & flag) === flag
}

/**
 * Remainder that is never negative for a positive `mod`, unlike `%`, so that the index before the
 * first item of a carousel wraps to the last one.
 *
 * @internal
 */
export function mod(n: number, mod: number): number {
    return ((n % mod) + mod) % mod
}

/**
 * Keeps a value, such as an index or a slider position, between `min` and `max`.
 *
 * @returns `min` if `max` is smaller than `min`
 *
 * @internal
 */
export function bound(val: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, val))
}

/**
 * Reads a property by a dot-separated path, so that props such as `field` can point into nested
 * objects of the app.
 *
 * @remarks
 * A key that contains a dot can't be reached.
 *
 * @returns `null` if a step on the way is missing or falsy, `undefined` if only the last key is
 * missing
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((o, i) => (o ? o[i] : null), obj)
}

/**
 * `Array.indexOf` with the app's own idea of equality, such as `customIsChecked` of BTable (#235).
 *
 * @param fn - gets an element of `array` first and `obj` second. Without it, `===` decides.
 * @returns `-1` also when there is no array
 *
 * @internal
 */
export function indexOf<T>(
    array: T[] | null | undefined,
    obj: T,
    fn?: (a: T, b: T) => boolean,
): number {
    if (!array) return -1

    if (!fn || typeof fn !== 'function') return array.indexOf(obj)

    for (let i = 0; i < array.length; i++) {
        if (fn(array[i], obj)) {
            return i
        }
    }

    return -1
}

// Lets `merge()` take only the options to change, at any depth. The type has edge cases that
// don't matter here: https://stackoverflow.com/questions/61132262/typescript-deep-partial
type DeepPartial<T> = { [K in keyof T]?: DeepPartial<T[K]> }

/**
 * @internal
 */
const isObject = (item: unknown) => typeof item === 'object' && !Array.isArray(item)
const mergeFn = <T>(
    target: { [K in keyof T]: T[K] },
    source: DeepPartial<T>,
    deep = false,
): { [K in keyof T]: T[K] } => {
    if (deep || !Object.assign) {
        const isDeep = (prop: keyof T) =>
            isObject(source[prop]) &&
            // `typeof null` is an object too, and merging two of them would make `{}`
            (source[prop] !== null || target?.[prop] !== null) &&
            target !== null &&
            Object.prototype.hasOwnProperty.call(target, prop) &&
            isObject(target[prop])
        const replaced = (Object.getOwnPropertyNames(source) as (keyof T)[])
            .map((prop) => ({
                [prop]: isDeep(prop)
                    ? mergeFn<T[keyof T]>(target[prop], source[prop] || {}, deep)
                    : source[prop],
            }))
            .reduce((a, b) => ({ ...a, ...b }), {})

        return {
            ...target,
            ...replaced,
        }
    } else {
        return Object.assign(target, source)
    }
}
/**
 * Applies the options of an app on top of the defaults.
 *
 * @remarks
 * Pass `deep` to merge nested objects too, such as icon packs (#1704). `target` then stays
 * unchanged, so use the result. Without it, nested objects are replaced and `target` itself is
 * changed. Arrays are always replaced. With `deep`, `null` doesn't replace an object.
 */
export const merge = mergeFn

/**
 * Recognizes phones and tablets by their user agent, for the pickers that switch to the native
 * input there (`mobileNative`).
 *
 * @remarks
 * Call `any()` and use the result as a boolean only: the checks return the match of the user agent.
 * All of them are `false` on a server.
 *
 * Based on https://www.abeautifulsite.net/detecting-mobile-devices-with-javascript
 *
 * @internal
 */
export const isMobile = {
    Android: function () {
        return typeof window !== 'undefined' && window.navigator.userAgent.match(/Android/i)
    },
    BlackBerry: function () {
        return typeof window !== 'undefined' && window.navigator.userAgent.match(/BlackBerry/i)
    },
    iOS: function () {
        // Safari on an iPad says that it is a Mac, so also look for a touch screen (#3343)
        return (
            typeof window !== 'undefined' &&
            (window.navigator.userAgent.match(/iPhone|iPad|iPod/i) ||
                (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1))
        )
    },
    Opera: function () {
        return typeof window !== 'undefined' && window.navigator.userAgent.match(/Opera Mini/i)
    },
    Windows: function () {
        return typeof window !== 'undefined' && window.navigator.userAgent.match(/IEMobile/i)
    },
    any: function () {
        return (
            isMobile.Android() ||
            isMobile.BlackBerry() ||
            isMobile.iOS() ||
            isMobile.Opera() ||
            isMobile.Windows()
        )
    },
} as const

/**
 * Removes an element from the page. Does nothing if it isn't in one.
 *
 * @remarks
 * The fallback is for Internet Explorer, which has no `el.remove()` and which Vue 3 doesn't
 * support. New code can call `el.remove()`.
 */
export function removeElement(el: Element) {
    if (typeof el.remove !== 'undefined') {
        el.remove()
    } else if (typeof el.parentNode !== 'undefined' && el.parentNode !== null) {
        el.parentNode.removeChild(el)
    }
}

/**
 * Moves an element into a new element at the end of `<body>`, so that a scrolling container
 * can't cut it off.
 *
 * @remarks
 * For `appendToBody`, and for the cell that is dragged in BTable. Needs a browser. The caller has
 * to:
 *
 * - position the content, and give the new elements the classes that the CSS needs
 * - remove the returned element when the component is unmounted
 * - move `el` back before that, to keep it: it is moved here, not copied (#4413)
 * - not call this from a `mounted()` that runs after `beforeUnmount()` (#4402)
 *
 * @returns the outer element, whose only child holds `el`
 */
export function createAbsoluteElement(el: Element): HTMLElement {
    const root = document.createElement('div')
    root.style.position = 'absolute'
    root.style.left = '0px'
    root.style.top = '0px'
    // an `expanded` dropdown inside fills this width
    root.style.width = '100%'
    // the content is positioned, so an empty line would only block the page below (#3113)
    root.style.height = '0px'
    if (el.parentNode) setOrigin(root, el.parentNode)
    const wrapper = document.createElement('div')
    // the content is placed from its corner, which would be on the right in a right-to-left page
    wrapper.style.position = 'absolute'
    wrapper.style.left = '0px'
    wrapper.style.top = '0px'
    root.appendChild(wrapper)
    wrapper.appendChild(el)
    document.body.appendChild(root)
    return root
}

/**
 * Tells a component instance from an element or another value.
 *
 * @remarks
 * Nothing in Buefy calls it. It stays because it is published.
 */
export function isVueComponent(c: unknown): c is ComponentPublicInstance {
    return (
        c != null &&
        (c as ComponentPublicInstance).$ != null &&
        (c as ComponentPublicInstance).$.vnode != null
    )
}

/**
 * Makes the text of a user safe to search for with `RegExp`, such as a BTable filter (#315).
 *
 * @remarks
 * Based on http://stackoverflow.com/a/6969486
 *
 * @internal
 */
export function escapeRegExpChars(value: string | null | undefined): string | null | undefined {
    if (!value) return value

    // eslint-disable-next-line
    return value.replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, '\\$&')
}
/**
 * Lets a BTable filter find accented text when the user types no accents (#3606).
 *
 * @remarks
 * Also search the original text, or a search that has accents finds nothing. Letters that Unicode
 * doesn't split into a base letter and a mark, such as `ø`, stay as they are.
 *
 * Based on https://stackoverflow.com/a/37511463
 *
 * @internal
 */
export function removeDiacriticsFromString(value: string): string {
    if (!value) return value

    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/**
 * One column of a sort by several columns in BTable.
 *
 * @remarks
 * `field` is a path for {@link getValueByPath}. A `customSort` replaces the comparison and has to
 * apply `isAscending` itself, because its result is not reversed.
 */
export interface MultiColumnSortPriority<T> {
    field?: string
    order: 'asc' | 'desc'
    customSort?: (a: Record<string, T>, b: Record<string, T>, isAscending: boolean) => number
}

/**
 * The value that a row is sorted by, ready for {@link compareSortValues}. The case of texts doesn't
 * matter, and `NaN` counts as missing: it is neither less nor greater than a number, which would
 * mix up the others.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getSortValue(row: any, field: string): any {
    const value = getValueByPath(row, field)
    if (typeof value === 'string') return value.toUpperCase()
    return Number.isNaN(value) ? null : value
}

/**
 * The order that BTable uses for one column and for several, so that both sort alike (#4575).
 * Missing values come last in ascending order.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function compareSortValues(a: any, b: any, isAsc: boolean): number {
    const direction = isAsc ? 1 : -1
    if (isNil(a) || isNil(b)) return direction * (+isNil(a) - +isNil(b))
    return a > b ? direction : a < b ? -direction : 0
}

/**
 * Sorts the rows of BTable by several columns. An earlier column wins over a later one.
 *
 * @returns a new array with the same row objects
 */
export function multiColumnSort<T>(
    inputArray: Record<string, T>[],
    sortingPriority: MultiColumnSortPriority<T>[],
): Record<string, T>[] {
    // `Array.sort` puts `undefined` last in both directions and doesn't pass it to `customSort`
    const rows = inputArray.filter((row) => row !== undefined)
    const missingRows = new Array(inputArray.length - rows.length).fill(undefined)
    if (rows.length < 2) return [...rows, ...missingRows]

    // Reads each value once and not for every comparison, because rows are often reactive. Keeps
    // the row objects, which the selection and events refer to (#4575).
    const entries = rows.map((row) => ({
        row,
        values: sortingPriority.map(({ field, customSort }) =>
            typeof customSort === 'function' ? null : getSortValue(row, field!),
        ),
    }))
    entries.sort((a, b) =>
        sortingPriority.reduce((result, { order, customSort }, i) => {
            const isAsc = order !== 'desc'
            const next =
                typeof customSort === 'function'
                    ? customSort(a.row, b.row, isAsc)
                    : compareSortValues(a.values[i], b.values[i], isAsc)
            return result || next
        }, 0),
    )
    return [...entries.map(({ row }) => row), ...missingRows]
}

/**
 * `new Event()` with a fallback for Internet Explorer 11 (#2286), which Vue 3 doesn't support.
 *
 * @remarks
 * The library doesn't call it. New code can call `new Event()`.
 */
export function createNewEvent(eventName: string): Event {
    let event
    if (typeof Event === 'function') {
        event = new Event(eventName)
    } else {
        event = document.createEvent('Event')
        event.initEvent(eventName, true, true)
    }
    return event
}

/**
 * Lets props such as `width` and `maxHeight` take a number of pixels or any CSS length.
 *
 * @returns a number, also as a string, with `px`; other strings unchanged, but `px` for an empty
 * one; `null` for `undefined`
 */
export function toCssWidth(width: number | string | undefined): string | null {
    return width === undefined ? null : isNaN(+width) ? `${width}` : width + 'px'
}

const STATUS_COLORS = ['is-info', 'is-success', 'is-warning', 'is-danger']

/**
 * Returns the status color (`is-info`, `is-success`, `is-warning` or `is-danger`)
 * in a space-separated type such as `is-danger is-light` (#4059).
 *
 * @internal
 */
export function findStatusColor(type: unknown): string | undefined {
    if (typeof type !== 'string') return undefined
    return type.split(/\s+/).find((c) => STATUS_COLORS.includes(c))
}

/**
 * The month names for the calendar, from `Intl`, so that Buefy ships no translations.
 *
 * @param locale - `undefined` uses the locale of the browser
 * @returns the names by `Date.getMonth()`
 *
 * @internal
 */
export function getMonthNames(
    locale?: string | string[],
    format: Intl.DateTimeFormatOptions['month'] = 'long',
): string[] {
    const dates = []
    for (let i = 0; i < 12; i++) {
        dates.push(new Date(2000, i, 15))
    }
    const dtf = dateTimeFormat(locale, {
        month: format,
    })
    return dates.map((d) => dtf.format(d))
}

/**
 * The weekday names for the calendar, from `Intl`, so that Buefy ships no translations.
 *
 * @param locale - `undefined` uses the locale of the browser
 * @returns the names by `Date.getDay()`, so Sunday is first, whatever day the week starts on
 *
 * @internal
 */
export function getWeekdayNames(
    locale?: string | string[],
    format: Intl.DateTimeFormatOptions['weekday'] = 'narrow',
): string[] {
    const dates = []
    // local dates, as the formatter uses the local time zone: don't mix in UTC (#3278)
    for (let i = 0; i < 7; i++) {
        const dt = new Date(2000, 0, i + 1)
        dates[dt.getDay()] = dt
    }
    const dtf = dateTimeFormat(locale, { weekday: format })
    return dates.map((d) => dtf.format(d))
}

/**
 * Reads the parts of a date or time that a user typed, with a pattern in the order of the locale.
 *
 * @remarks
 * Put a name in angle brackets before each capturing group, as in `(?!=<day>)(\d+)`. This only
 * looks like a named group: it carries the name and practically always matches. Names are
 * given to the groups by their order, so a group without a name shifts the ones after it.
 *
 * @example
 * `matchWithGroups('(?!=<hour>)(\\d+):(?!=<minute>)(\\d+)', '10:30')` returns
 * `{ hour: '10', minute: '30' }`
 *
 * @returns every name with `null` if the text doesn't match
 * @throws RangeError if the pattern has no name
 *
 * @internal
 */
export function matchWithGroups(pattern: string, str: string): Record<string, string | null> {
    const matches = str.match(pattern)
    const groupNames = pattern.toString().match(/<([^<>]+)>/g)
    if (groupNames == null) {
        throw new RangeError('pattern must contain at least one group')
    }
    return (
        groupNames
            .map((group) => {
                const groupMatches = group.match(/<([^<>]+)>/)
                // @ts-expect-error - groupMatches should never be null
                return groupMatches[1]
            })
            // `matches[0]` is the whole match, so the name at `index` belongs to the next one
            .reduce(
                (acc, curr, index) => {
                    if (matches && matches.length > index) {
                        acc[curr] = matches[index + 1]
                    } else {
                        acc[curr] = null
                    }
                    return acc
                },
                {} as Record<string, string | null>,
            )
    )
}

/**
 * Whether the browser can show WebP, for `webpFallback` of BImage.
 *
 * @remarks
 * Loads a tiny image. Never rejects, and resolves `false` on a server.
 *
 * Based on https://github.com/fregante/supports-webp
 *
 * @internal
 */
export function isWebpSupported(): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        const image = new Image()
        image.onerror = () => resolve(false)
        image.onload = () => resolve(image.width === 1)
        image.src =
            'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='
    }).catch(() => false)
}

/**
 * For click-outside checks: inside a shadow root, `event.target` seen from `document` is the host
 * element, so use `event.composedPath()[0]` there (#2603).
 *
 * @remarks
 * It only detects a root component that has a `shadowRoot` option. Vue 3.4's
 * `defineCustomElement()` doesn't add one.
 */
// only `$root` is picked, because a whole `ComponentPublicInstance` gives type errors
export function isCustomElement(vm: Pick<ComponentPublicInstance, '$root'>) {
    return vm.$root != null && 'shadowRoot' in vm.$root.$options
}

/** For `Array.filter`: drops `undefined` and narrows the type. Keeps `null`. */
export const isDefined = <T>(d: T | undefined): d is T => d !== undefined

/**
 * @internal
 */
export const isNil = (value: unknown) => value === null || value === undefined

/**
 * A `<template v-for>` or several elements in a slot arrive as one fragment, so look at its
 * children to see or count them.
 */
export function isFragment(vnode: VNode): boolean {
    return vnode.type === Fragment
}

/**
 * Leaves out comments, such as the one of a false `v-if`, text and static HTML, when BField
 * counts its children. Fragments pass, so check for them first with {@link isFragment}.
 */
export function isTag(vnode: VNode): boolean {
    return vnode.type !== Comment && vnode.type !== Text && vnode.type !== Static
}

/**
 * Gets the component behind a vnode, so that a programmatic API can call its methods.
 *
 * @remarks
 * A component that uses `expose` and has a template ref gives only what it exposes. Any other
 * gives the whole instance.
 *
 * @returns `undefined` until the vnode has been mounted
 */
// `exposeProxy` is internal to Vue, which doesn't export the function that creates it:
// https://github.com/vuejs/core/blob/1c525f75a3d17a6356d5f66765623c0ae7c0ebcc/packages/runtime-core/src/component.ts#L1036-L1054
export function getComponentFromVNode(
    vnode: VNode,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ComponentPublicInstance | Record<string, any> | null | undefined {
    if (!vnode) {
        return undefined
    }
    const { component } = vnode
    if (!component) {
        return undefined
    }
    return (component.exposed && component.exposeProxy) || component.proxy
}

/**
 * Gives an app what was installed on another one, such as components, directives and plugins.
 *
 * @remarks
 * A programmatic component, such as a modal, needs a new app, which would otherwise know nothing
 * of the app that opens it (ntohq/buefy-next#101).
 *
 * Call it before anything is registered on `dest` and before `dest` is mounted, because it
 * replaces what `dest` has. The two apps then share the same objects, so what is registered on one
 * of them later also shows in the other. Only the prefix of the ids from `useId()` is different.
 *
 * It depends on internals of Vue:
 * https://github.com/vuejs/core/blob/b775b71c788499ec7ee58bc2cf4cd04ed388e072/packages/runtime-core/src/apiCreateApp.ts#L170-L190
 * Other plugins that keep state on the app itself need a line here, as vue-i18n does.
 */
export function copyAppContext(src: App, dest: App) {
    // replacing `_context` won't work, because the methods of an app don't read it from there
    const { _context: srcContext } = src
    const { _context: destContext } = dest
    destContext.config = srcContext.config
    destContext.mixins = srcContext.mixins
    destContext.components = srcContext.components
    destContext.directives = srcContext.directives
    destContext.provides = srcContext.provides
    // @ts-expect-error - optionsCache is internal field
    destContext.optionsCache = srcContext.optionsCache
    // @ts-expect-error - propsCache is internal field
    destContext.propsCache = srcContext.propsCache
    // @ts-expect-error - emitsCache is internal field
    destContext.emitsCache = srcContext.emitsCache
    // without it, `useI18n()` of vue-i18n fails in the new app (ntohq/buefy-next#153)
    if ('__VUE_I18N_SYMBOL__' in src) {
        dest.__VUE_I18N_SYMBOL__ = src.__VUE_I18N_SYMBOL__
    }
    separateIds(dest)
}

/** Which drag event {@link translateTouchAsDragEvent} makes out of a touch event. */
export interface TranslateTouchAsDragEventOptions {
    type: 'dragstart' | 'dragend' | 'drop' | 'dragover' | 'dragleave'
    /**
     * Has no effect. It is still here because the type is published.
     *
     * @deprecated since 3.5. Leave it out, and dispatch the event on the element yourself.
     */
    target?: Element
}

/**
 * Makes a drag event from a touch event, so that the drag and drop of BTable also works on touch
 * screens (buefy/buefy#3916).
 *
 * @remarks
 * Dispatch the returned event yourself. Each event has a new, empty `dataTransfer`, so data that
 * is set on `dragstart` is not there on `drop`. The position is that of the finger, whichever
 * element you dispatch the event on. Only the first touch counts.
 */
export const translateTouchAsDragEvent = (
    event: TouchEvent,
    options: TranslateTouchAsDragEventOptions,
) => {
    const { type } = options
    // `touches` is empty when the last finger is lifted
    const touch = event.touches[0] || event.changedTouches[0]
    return new DragEvent(type, {
        dataTransfer: new DataTransfer(),
        bubbles: true,
        // without it, `pageX` and `pageY` of a made event don't count the scrolling of the page
        view: event.view,
        screenX: touch.screenX,
        screenY: touch.screenY,
        clientX: touch.clientX,
        clientY: touch.clientY,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
    })
}
