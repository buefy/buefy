import { normalizeClass, warn } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'

/**
 * The size of a part. Names have no `is-`, and `string` is for a size of the app itself.
 *
 * @public
 */
export type CssSize = 'small' | 'normal' | 'medium' | 'large' | (string & {})

/**
 * The color of a part. Names have no `is-`, so `type="is-primary"` is `primary`. Of several names,
 * only the first one becomes `type`. The others are in `classes`.
 *
 * @public
 */
export interface CssColor {
    type: string | undefined
    /** The second name of a type such as `is-primary is-light`. */
    tone: 'light' | 'dark' | undefined
}

type CssMenuPosition = 'top-right' | 'top-left' | 'bottom-left' | 'bottom-right'

/** For a part that always looks the same. */
type CssNoState = Record<never, never>

/**
 * The parts that the `cssAdapter` option is asked for, and what it gets to know about each.
 *
 * @remarks
 * Experimental, like the option: a minor version can add, change and remove parts and states.
 *
 * A part is an element that has a class without an adapter, or a native control. Components that
 * aren't here keep Buefy's classes for now.
 *
 * The name before the dot is the component. Alone, it is the root element, except for the ones with
 * a `.control` around them: `input` and `select` are the native control, and `checkbox-button` and
 * `radio-button` are the button.
 *
 * There is no `disabled` if the component has a native control: in CSS, that is `:disabled`, or
 * `:has(:disabled)` for the elements around it. Buefy doesn't know about a disabled `<fieldset>`.
 *
 * @public
 */
export interface CssPartStates {
    button: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        loading: boolean
        outlined: boolean
        expanded: boolean
        inverted: boolean
        focused: boolean
        active: boolean
        hovered: boolean
        selected: boolean
    }

    /** The box around an icon, except for the ones that are `input.icon` or `select.icon`. */
    icon: CssColor & {
        size: CssSize | undefined
        /** The icon is drawn with lines, so it must not be filled. */
        stroke: boolean
        /** It stands for something that is loading, and should turn. */
        spinning: boolean
    }

    field: {
        horizontal: boolean
        expanded: boolean
        /** Where the label is, if it isn't above the field. */
        labelPosition: 'inside' | 'on-border' | undefined
        /** There is a number input right inside. */
        hasNumberinput: boolean
        /** Of that number input. Its first button moves a label that is on the border. */
        numberinputSize: CssSize | undefined
        /** The buttons of that number input are attached to it. */
        numberinputCompact: boolean
    }
    /** The column of a horizontal field that has the label. */
    'field.label-column': {
        /** `normal` if the label is next to a control, and has to line up with its text. */
        size: CssSize | undefined
    }
    'field.label': { horizontal: boolean }
    /** Around the controls of a field that is horizontal or has several of them. */
    'field.body': { horizontal: boolean }
    /** The field that Buefy adds around several controls. It is this part in place of `field`. */
    'field.group': CssPartStates['field'] & {
        /** Next to each other with a gap. */
        grouped: boolean
        /** Attached to each other. */
        addons: boolean
        /** They go on in the next line if there is no room. */
        wrap: boolean
        position: 'centered' | 'right' | (string & {}) | undefined
    }
    'field.message': CssColor

    /** Around the input and its icons. */
    'input.control': {
        size: CssSize | undefined
        expanded: boolean
        loading: boolean
        hasIconLeft: boolean
        /** Also for the icon of the status, and while it is loading, which shows in that place. */
        hasIconRight: boolean
        /** The field around it shows a message, which comes right below. */
        hasMessage: boolean
    }
    /** `type` is the color of the field around it. The same for `select.box` and `select`. */
    input: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** It is a `<textarea>`. */
        multiline: boolean
        /** The same as in `input.control`, for the space beside the text. */
        hasIconLeft: boolean
        hasIconRight: boolean
    }
    'input.icon': CssPartStates['icon'] & { side: 'left' | 'right'; clickable: boolean }
    /** How many characters are left. */
    'input.counter': { visible: boolean }

    'select.control': { expanded: boolean; hasIconLeft: boolean }
    /** Right around the native `<select>`. It can show the arrow, which a `<select>` can't. */
    'select.box': CssColor & {
        size: CssSize | undefined
        expanded: boolean
        loading: boolean
        multiple: boolean
        rounded: boolean
        empty: boolean
        hasIconLeft: boolean
    }
    /** The native `<select>`. It has no class without an adapter. */
    select: CssPartStates['select.box']
    'select.icon': CssPartStates['icon'] & { side: 'left' }

    /** The label around the native input. The same for radio and switch. */
    checkbox: { size: CssSize | undefined; checked: boolean }
    /**
     * The native input. It has no class without an adapter. In CSS, `:checked` and `:indeterminate`
     * tell its state. The same for all parts that end in `.input`.
     */
    'checkbox.input': CssColor & { size: CssSize | undefined }
    /** What people see instead of the native input. */
    'checkbox.check': CssColor & { checked: boolean; indeterminate: boolean }
    'checkbox.label': CssNoState

    /**
     * `checked` follows `v-model`. Without it, `checked` stays `true` after people choose another
     * radio of the group. In CSS, `:checked` of the native input is always right.
     */
    radio: { size: CssSize | undefined; checked: boolean }
    'radio.input': CssColor & { size: CssSize | undefined }
    /** See `radio` for `checked`. */
    'radio.check': CssColor & { checked: boolean }
    'radio.label': CssNoState

    switch: {
        size: CssSize | undefined
        rounded: boolean
        outlined: boolean
        /** The label is on the left. */
        leftLabel: boolean
        checked: boolean
    }
    'switch.input': CssColor & {
        /** The color while it is off. */
        passiveType: string | undefined
        size: CssSize | undefined
        rounded: boolean
        outlined: boolean
    }
    'switch.check': CssColor & {
        /** The same as in `switch.input`. */
        passiveType: string | undefined
        checked: boolean
        pressed: boolean
    }
    'switch.label': CssNoState

    'checkbox-button.control': { expanded: boolean }
    /** `type` is also there while it isn't checked. Without an adapter, it has no color then. */
    'checkbox-button': CssColor & {
        size: CssSize | undefined
        focused: boolean
        checked: boolean
    }
    'checkbox-button.input': CssColor & { size: CssSize | undefined }
    'radio-button.control': { expanded: boolean }
    /** See `checkbox-button` for `type`, and `radio` for `checked`. */
    'radio-button': CssColor & {
        size: CssSize | undefined
        focused: boolean
        checked: boolean
    }
    'radio-button.input': CssColor & { size: CssSize | undefined }

    numberinput: {
        expanded: boolean
        /** The buttons are attached to the input. */
        compact: boolean
    }
    /** Around a button. */
    'numberinput.control': { operation: 'plus' | 'minus' }
    'numberinput.button': CssColor & {
        size: CssSize | undefined
        rounded: boolean
        operation: 'plus' | 'minus'
        /**
         * At the limit, or because of the prop. The button can have only `aria-disabled` then, to
         * keep the focus. In a disabled `<fieldset>`, only `:disabled` says so.
         */
        disabled: boolean
    }

    /** With `append-to-body`, also the element around the menu in the body. */
    dropdown: {
        active: boolean
        disabled: boolean
        expanded: boolean
        hoverable: boolean
        /** A tap or a key opened a menu that is `hoverable`. The pointer does nothing then. */
        touchEnabled: boolean
        inline: boolean
        /**
         * On a phone, it opens as a modal. This is the setting and also `true` on a wide screen, so
         * put the look into a media query.
         */
        mobileModal: boolean
        /** The same as in `dropdown.menu`. */
        position: CssMenuPosition | undefined
        /** It is the element around the menu in the body, and not the root. */
        inBody: boolean
    }
    'dropdown.trigger': { active: boolean; disabled: boolean }
    /** Covers the page behind a menu, on phones. */
    'dropdown.background': { active: boolean }
    /** Buefy shows and hides it. It has its place in `style` with `append-to-body`. */
    'dropdown.menu': {
        active: boolean
        inline: boolean
        expanded: boolean
        /** See `dropdown`. */
        mobileModal: boolean
        /** Where it opens. Below the trigger and to the right if it is missing. */
        position: CssMenuPosition | undefined
        /** Don't set `top`, `right`, `bottom` or `left` then, which Buefy does in `style`. */
        inBody: boolean
    }
    'dropdown.content': { scrollable: boolean }
    'dropdown.item': {
        /** It is the value of the dropdown, or one of them. */
        selected: boolean
        disabled: boolean
        paddingless: boolean
        /** Not something to choose, but for example a search field. */
        custom: boolean
        /** A link inside gets the focus, and not the item. */
        hasLink: boolean
    }
    'dropdown.divider': CssNoState

    /** With `append-to-body`, also the element around the list in the body. */
    autocomplete: {
        expanded: boolean
        /** It is the element around the list in the body, and not the root. */
        inBody: boolean
    }
    /** Buefy shows and hides it. It has its place in `style` with `append-to-body`. */
    'autocomplete.menu': { position: 'top' | 'bottom'; inBody: boolean }
    /** The element that scrolls. It has to, and the items have to be positioned in it. */
    'autocomplete.content': CssNoState
    'autocomplete.header': { hovered: boolean; selectable: boolean }
    'autocomplete.group': CssNoState
    'autocomplete.group-label': CssNoState
    'autocomplete.option': { hovered: boolean }
    'autocomplete.empty': CssNoState
    'autocomplete.footer': { hovered: boolean; selectable: boolean }

    modal: {
        fullScreen: boolean
        /** It covers an element of the app, and not the page. */
        inContainer: boolean
    }
    'modal.background': CssNoState
    'modal.content': {
        fullScreen: boolean
        /** The app puts a card inside, which brings its own look. */
        hasCard: boolean
    }
    'modal.close': CssNoState
}

/**
 * The name of a part, such as `input.icon`.
 *
 * @public
 */
export type CssPartName = keyof CssPartStates

/**
 * What an adapter gets for one element. A `switch` over `name` tells TypeScript which `state` it is.
 *
 * @public
 */
export type CssPart<Name extends CssPartName = CssPartName> = {
    [N in Name]: {
        name: N
        state: CssPartStates[N]
        /** What Buefy would use, without the classes of the app. */
        classes: string[]
    }
}[Name]

/**
 * Gives the classes of a part, for the look of another CSS framework.
 *
 * @remarks
 * Experimental: this can change in a minor version.
 *
 * It replaces the classes of Buefy. Those of the app, in `class` and in props such as
 * `custom-class`, always stay. So do the names of Buefy that start with `b-`.
 *
 * It runs for each element, and again when its state changes, also on a server. So it has to be
 * fast, and to give the same answer for the same state. Vue keeps the answer until then.
 *
 * Don't use `dropdown-menu`, `dropdown-trigger`, `dropdown-item`, `has-link` or `modal` for another
 * part than the one that has the class without an adapter. Scripts also find the elements of apps
 * by these names.
 *
 * Some classes never come here, and need CSS next to the adapter: `is-clipped` and
 * `is-clipped-touch` on `<html>` and `is-noscroll` on `<body>`, which keep the page from scrolling,
 * and the names of transitions, such as `fade-enter-active`.
 *
 * @returns Nothing for a part that it doesn't know. The next adapter of a list is asked then, and at
 * the end the classes of Buefy stay. An empty text or list is for no classes.
 *
 * @example
 * ```ts
 * const adapter: CssAdapter = ({ name, state }) => {
 *     switch (name) {
 *         case 'button':
 *             return ['btn', `btn-${state.type ?? 'secondary'}`, state.size === 'small' && 'btn-sm']
 *         case 'input':
 *             return 'form-control'
 *         default:
 *             return undefined
 *     }
 * }
 * ```
 * @public
 */
export type CssAdapter = (
    part: CssPart,
) => string | (string | false | null | undefined)[] | null | undefined

/** A state as the components have it: a text or an object of classes is still one. */
type RawState<State> = {
    [Key in Exclude<keyof State, 'tone'>]: State[Key] extends boolean ? boolean : unknown
}

/**
 * No adapter can take these away: every name that starts with `b-`, which is Buefy's own, and
 * `animation-content`, by which a Tooltip finds the modal around it.
 */
const KEPT = /^(b-.+|animation-content)$/

const isTone = (name: string) => name === 'light' || name === 'dark'

function readState(raw: Record<string, unknown>) {
    const state: Record<string, unknown> = {}
    for (const key in raw) {
        const value = raw[key]
        if (typeof value === 'boolean') {
            state[key] = value
            continue
        }
        const names = normalizeClass(value)
            .split(/\s+/)
            .map((name) => name.replace(/^is-/, ''))
        // `is-light` alone is a color too
        const main = names.find((name) => !isTone(name)) ?? names[0]
        state[key] = main || undefined
        if (key === 'type') state.tone = names.find((name) => isTone(name) && name !== main)
    }
    return state
}

/** Not for each app, because a server makes one for each request. */
let hasWarned = false

/** The adapters of the `cssAdapter` option, or `undefined` if there is none. */
const getAdapters = ({ $ }: Pick<ComponentPublicInstance, '$'>): CssAdapter[] | undefined => {
    const { cssAdapter } = getConfig($.appContext)
    if (!cssAdapter) return undefined
    // a list may have empty places, as `[dark && darkAdapter, adapter]` has
    const list = (Array.isArray(cssAdapter) ? cssAdapter : [cssAdapter]).filter(Boolean)
    const adapters = list.filter((adapter) => typeof adapter === 'function')
    if (adapters.length < list.length && !hasWarned) {
        hasWarned = true
        // Vue only prints this in development
        warn('The `cssAdapter` option has to be a function or a list of functions.')
    }
    return adapters.length > 0 ? adapters : undefined
}

/** The parts that always look the same, so they have no state to tell. */
type StatelessPartName = {
    [Name in CssPartName]: keyof CssPartStates[Name] extends never ? Name : never
}[CssPartName]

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
    <Name extends StatelessPartName>(
        this: Pick<ComponentPublicInstance, '$'>,
        name: Name,
        classes: unknown,
    ): unknown
    <Name extends CssPartName>(
        this: Pick<ComponentPublicInstance, '$'>,
        name: Name | CssRootPart,
        classes: unknown,
        getState: () => RawState<CssPartStates[Name]>,
        appClass?: unknown,
    ): unknown
}

/**
 * The classes of a part: those of the adapter, or else what Buefy has always used. Put it into the
 * `methods` of a component, and call it in a computed property for each part.
 *
 * @remarks
 * This file is the only place that knows about adapters. A component only names its parts, and says
 * which classes and which state they have.
 *
 * A part is for one element, and every element with a class of Buefy needs one. Otherwise Bulma's
 * name stays there, without a style. Every class that depends on something needs a state that says
 * the same. `cssAdapter.parts.spec.ts` checks both.
 *
 * Leave classes that come from the app out of `classes`, and put them next to the result.
 *
 * @param name - A component with a `cssPart` prop passes that for its root if it is set.
 * @param classes - Used as they are without an adapter.
 * @param getState - A function, because without an adapter nobody needs the state.
 * @param appClass - Only for a class of the app that has always come after the first one of Buefy.
 * It has to stay there, because apps have the HTML in snapshots. `classes` has to be a list then.
 */
export const buefyClass: BuefyClass = function (
    this: Pick<ComponentPublicInstance, '$'>,
    name: CssPartName | CssRootPart,
    classes: unknown,
    getState?: () => object,
    appClass?: unknown,
): unknown {
    const adapters = getAdapters(this)
    if (!adapters) {
        if (!appClass) return classes
        const [first, ...rest] = classes as unknown[]
        return [first, appClass, rest]
    }
    const part = typeof name === 'string' ? { name, classes: null, state: null } : name
    const own = normalizeClass([classes, part.classes]).split(/\s+/).filter(Boolean)
    const state = readState(Object.assign({}, getState?.(), part.state) as Record<string, unknown>)
    const request = { name: part.name, state, classes: own } as unknown as CssPart
    let answer: ReturnType<CssAdapter>
    for (const adapter of adapters) {
        answer = adapter(request)
        if (answer != null) break
    }
    // an element that never had a class gets no empty `class` either
    if (answer == null && !classes) return appClass
    return [answer == null ? own : [own.filter((item) => KEPT.test(item)), answer], appClass]
}

/**
 * The attributes for a component of Buefy whose root is a part of the component around it, such as
 * the icon in an input. That component needs a `cssPart` prop.
 *
 * @remarks
 * An adapter is asked once for each element, because two answers could contradict each other. So the
 * component inside asks, with the name of this part, and adds its own state.
 *
 * @param getState - Only what the component inside doesn't know.
 */
export function getRootPartAttrs<Name extends keyof InnerRoots>(
    vm: Pick<ComponentPublicInstance, '$'>,
    name: Name,
    classes: unknown,
    getState: () => RawState<Omit<CssPartStates[Name], keyof CssPartStates[InnerRoots[Name]]>>,
): { class: unknown } | { cssPart: CssRootPart } {
    return getAdapters(vm) ? { cssPart: { name, classes, state: getState() } } : { class: classes }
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
