import { normalizeClass } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { getConfig } from './appConfig'

/** `string` is for a size of the app itself. */
type CssSize = 'small' | 'normal' | 'medium' | 'large' | (string & {})

/** The color of a part. Names have no `is-`, so `type="is-primary"` is `primary`. */
interface CssColor {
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
 * A part is an element that has a class without an adapter. The part before the dot is the
 * component. Components that aren't here keep Buefy's classes for now.
 *
 * There is no `disabled` for a part with a native control, which has `:disabled` in CSS. That also
 * knows about a disabled `<fieldset>`.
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

    /** The box around an icon. The one in an input is also the part `input.icon`. */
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
    /** The field that Buefy adds around several controls. It is also the part `field`. */
    'field.group': {
        /** Next to each other with a gap. */
        grouped: boolean
        /** Attached to each other. */
        addons: boolean
        multiline: boolean
        position: 'centered' | 'right' | (string & {}) | undefined
    }
    'field.message': CssColor

    /** Around the input and its icons. */
    'input.control': {
        size: CssSize | undefined
        expanded: boolean
        loading: boolean
        hasIconLeft: boolean
        hasIconRight: boolean
        /** The field around it shows a message, which comes right below. */
        hasMessage: boolean
    }
    input: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** It is a `<textarea>`. */
        multiline: boolean
    }
    'input.icon': { side: 'left' | 'right'; clickable: boolean }
    /** How many characters are left. */
    'input.counter': { visible: boolean }

    'select.control': { expanded: boolean; hasIconLeft: boolean }
    /** Around the native `<select>`, which has no class. */
    select: CssColor & {
        size: CssSize | undefined
        expanded: boolean
        loading: boolean
        multiple: boolean
        rounded: boolean
        empty: boolean
    }
    'select.icon': { side: 'left' }

    /** The label around the native input, which has no class. The same for radio and switch. */
    checkbox: { size: CssSize | undefined; disabled: boolean; checked: boolean }
    /** What people see instead of the native input. */
    'checkbox.check': CssColor & { checked: boolean; indeterminate: boolean }
    'checkbox.label': { disabled: boolean }

    radio: { size: CssSize | undefined; disabled: boolean; checked: boolean }
    'radio.check': CssColor & { checked: boolean }
    'radio.label': { disabled: boolean }

    switch: {
        size: CssSize | undefined
        disabled: boolean
        rounded: boolean
        outlined: boolean
        /** The label is on the left. */
        leftLabel: boolean
        checked: boolean
    }
    'switch.check': CssColor & {
        /** The color while it is off. */
        passiveType: string | undefined
        checked: boolean
        pressed: boolean
    }
    'switch.label': { disabled: boolean }

    'checkbox-button.control': { expanded: boolean }
    /** `type` is also there while it isn't checked. Without an adapter, it has no color then. */
    'checkbox-button': CssColor & {
        size: CssSize | undefined
        disabled: boolean
        focused: boolean
        checked: boolean
    }
    'radio-button.control': { expanded: boolean }
    /** See `checkbox-button` for `type`. */
    'radio-button': CssColor & {
        size: CssSize | undefined
        disabled: boolean
        focused: boolean
        checked: boolean
    }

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
        /** Also while the button only has `aria-disabled`, to keep the focus. */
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
        mobileModal: boolean
        /** Where it opens. Below the trigger and to the right if it is missing. */
        position: CssMenuPosition | undefined
        inBody: boolean
    }
    'dropdown.content': { scrollable: boolean }
    'dropdown.item': {
        active: boolean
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
 * `custom-class`, always stay. So do the few that scripts need, such as `b-numberinput`.
 *
 * It runs for each element of each render, also on a server. So it has to be fast, and to give the
 * same answer for the same part.
 *
 * Don't use `dropdown-menu`, `dropdown-trigger`, `dropdown-item`, `has-link` or `modal` for another
 * part than the one that has the class without an adapter. Scripts also find the elements of apps
 * by these names.
 *
 * @returns Nothing for a part that it doesn't know, which keeps the classes of Buefy. An empty text
 * is for no classes.
 *
 * @example
 * ```ts
 * const adapter: CssAdapter = ({ name, state }) => {
 *     switch (name) {
 *         case 'button':
 *             return ['btn', `btn-${state.type ?? 'secondary'}`, state.size === 'small' && 'btn-sm']
 *         case 'input':
 *             return 'form-control'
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
 * Scripts find these, so no adapter can take them away. `animation-content` is for Tooltip.
 * Components that get parts later need more: `tab-item`, `step-item`, `notices`, `table-wrapper`,
 * `checkbox-cell` with `is-sticky`, `chevron-cell`, and two of Colorpicker.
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

/** Whether the classes on the page can have other meanings than those of Buefy. */
export const hasCssAdapter = ({ $ }: Pick<ComponentPublicInstance, '$'>) =>
    !!getConfig($.appContext).cssAdapter

/**
 * The classes of a part: those of the adapter, or else what Buefy has always used. Put it into the
 * `methods` of a component.
 *
 * @remarks
 * A part is for one element, and every element with a class of Buefy needs one. Otherwise Bulma's
 * name stays there, without a style (`cssAdapter.parts.spec.ts` finds it). Leave classes that come
 * from the app out, and put them next to the call.
 *
 * @param classes - Used as they are without an adapter.
 * @param getState - A function, because without an adapter nobody needs the state.
 */
export function buefyClass<Name extends CssPartName>(
    this: Pick<ComponentPublicInstance, '$'>,
    name: Name,
    classes: unknown,
    getState: () => RawState<CssPartStates[Name]>,
): unknown {
    const { cssAdapter } = getConfig(this.$.appContext)
    if (!cssAdapter) return classes
    const own = normalizeClass(classes).split(/\s+/).filter(Boolean)
    const part = { name, state: readState(getState()), classes: own } as unknown as CssPart
    const answer = cssAdapter(part)
    return answer == null ? own : [own.filter((item) => KEPT.test(item)), answer]
}
