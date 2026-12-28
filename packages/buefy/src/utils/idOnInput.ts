import { currentConfig } from './appConfig'

/**
 * The `id-on-input` prop, for components with one native element that a label can point to (#4659).
 *
 * @remarks
 * Not a part of `CompatFallthroughMixin`, because a table or a menu item has no such element. Their
 * `id` has to stay on the root, also if the app turns the option on for all components.
 */
export const idOnInputProp = {
    type: Boolean,
    default: () => currentConfig().defaultIdOnInput,
}
