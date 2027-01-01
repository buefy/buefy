import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'
import { cssHook } from './cssHook'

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
 * Each part gets what its component knows, and some get more that is only about them.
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
    'field.label-column': CssPartStates['field'] & {
        /** `normal` if the label is next to a control, and has to line up with its text. */
        size: CssSize | undefined
    }
    'field.label': CssPartStates['field']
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
    'field.message': CssPartStates['field'] & CssColor

    /** `type` is the color of the field around it. The same for `select`. */
    input: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** It is a `<textarea>`. */
        multiline: boolean
        expanded: boolean
        loading: boolean
        hasIconLeft: boolean
        /** Also for the icon of the status, and while it is loading, which shows in that place. */
        hasIconRight: boolean
        /** The field around it shows a message, which comes right below. */
        hasMessage: boolean
    }
    /** Around the input and its icons. */
    'input.control': CssPartStates['input']
    'input.icon': CssPartStates['icon'] & { side: 'left' | 'right'; clickable: boolean }
    /** How many characters are left. */
    'input.counter': CssPartStates['input'] & { visible: boolean }

    /** The native `<select>`. It has no class without an adapter. */
    select: CssColor & {
        size: CssSize | undefined
        expanded: boolean
        loading: boolean
        multiple: boolean
        rounded: boolean
        empty: boolean
        hasIconLeft: boolean
    }
    'select.control': CssPartStates['select']
    /** Right around the native `<select>`. It can show the arrow, which a `<select>` can't. */
    'select.box': CssPartStates['select']
    'select.icon': CssPartStates['icon'] & { side: 'left' }

    /** The label around the native input. The same for radio and switch. */
    checkbox: CssColor & { size: CssSize | undefined; checked: boolean; indeterminate: boolean }
    /**
     * The native input. It has no class without an adapter. In CSS, `:checked` and `:indeterminate`
     * tell its state. The same for all parts that end in `.input`.
     */
    'checkbox.input': CssPartStates['checkbox']
    /** What people see instead of the native input. */
    'checkbox.check': CssPartStates['checkbox']
    'checkbox.label': CssPartStates['checkbox']

    /**
     * `checked` follows `v-model`. Without it, `checked` stays `true` after people choose another
     * radio of the group. In CSS, `:checked` of the native input is always right.
     */
    radio: CssColor & { size: CssSize | undefined; checked: boolean }
    'radio.input': CssPartStates['radio']
    'radio.check': CssPartStates['radio']
    'radio.label': CssPartStates['radio']

    switch: CssColor & {
        /** The color while it is off. */
        passiveType: string | undefined
        size: CssSize | undefined
        rounded: boolean
        outlined: boolean
        /** The label is on the left. */
        leftLabel: boolean
        checked: boolean
        pressed: boolean
    }
    'switch.input': CssPartStates['switch']
    'switch.check': CssPartStates['switch']
    'switch.label': CssPartStates['switch']

    /** `type` is also there while it isn't checked. Without an adapter, it has no color then. */
    'checkbox-button': CssColor & {
        size: CssSize | undefined
        expanded: boolean
        focused: boolean
        checked: boolean
    }
    'checkbox-button.control': CssPartStates['checkbox-button']
    'checkbox-button.input': CssPartStates['checkbox-button']
    /** See `checkbox-button` for `type`, and `radio` for `checked`. */
    'radio-button': CssPartStates['checkbox-button']
    'radio-button.control': CssPartStates['radio-button']
    'radio-button.input': CssPartStates['radio-button']

    numberinput: CssColor & {
        size: CssSize | undefined
        /** Its buttons are round. */
        rounded: boolean
        expanded: boolean
        /** The buttons are attached to the input. */
        compact: boolean
    }
    /** Around a button. */
    'numberinput.control': CssPartStates['numberinput'] & { operation: 'plus' | 'minus' }
    'numberinput.button': CssPartStates['numberinput.control'] & {
        /**
         * At the limit, or because of the prop. The button can have only `aria-disabled` then, to
         * keep the focus. In a disabled `<fieldset>`, only `:disabled` says so.
         */
        disabled: boolean
    }

    'dropdown.trigger': {
        /** The menu is there: it is open, or `inline`, which is always open. */
        open: boolean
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
        scrollable: boolean
        /** Where it opens. Below the trigger and to the right if it is missing. */
        position: CssMenuPosition | undefined
    }
    /** With `append-to-body`, also the element around the menu in the body. */
    dropdown: CssPartStates['dropdown.trigger'] & {
        /** It is the element around the menu in the body, and not the root. */
        inBody: boolean
    }
    /** Covers the page behind a menu, on phones. */
    'dropdown.background': CssPartStates['dropdown.trigger']
    /** Buefy shows and hides it. It has its place in `style` with `append-to-body`. */
    'dropdown.menu': CssPartStates['dropdown.trigger'] & {
        /** Don't set `top`, `right`, `bottom` or `left` then, which Buefy does in `style`. */
        inBody: boolean
    }
    'dropdown.content': CssPartStates['dropdown.trigger']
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
    'dropdown.divider': CssPartStates['dropdown.item']

    /** With `append-to-body`, also the element around the list in the body. */
    autocomplete: {
        expanded: boolean
        /** It is the element around the list in the body, and not the root. */
        inBody: boolean
    }
    /** Buefy shows and hides it. It has its place in `style` with `append-to-body`. */
    'autocomplete.menu': CssPartStates['autocomplete'] & { position: 'top' | 'bottom' }
    /** The element that scrolls. It has to, and the items have to be positioned in it. */
    'autocomplete.content': { expanded: boolean }
    'autocomplete.header': CssPartStates['autocomplete.content'] & {
        /** With the arrow keys or the pointer. The focus stays in the input. */
        highlighted: boolean
        selectable: boolean
    }
    'autocomplete.group': CssPartStates['autocomplete.content']
    'autocomplete.group-label': CssPartStates['autocomplete.content']
    'autocomplete.option': CssPartStates['autocomplete.content'] & { highlighted: boolean }
    'autocomplete.empty': CssPartStates['autocomplete.content']
    'autocomplete.footer': CssPartStates['autocomplete.header']

    modal: {
        fullScreen: boolean
        /** It covers an element of the app, and not the page. */
        inContainer: boolean
        /** The app puts a card inside, which brings its own look. */
        hasCard: boolean
    }
    'modal.background': CssPartStates['modal']
    'modal.content': CssPartStates['modal']
    'modal.close': CssPartStates['modal']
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
