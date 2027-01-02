import { getCurrentInstance } from 'vue'

import { buefyClass, getAdapters } from './cssAdapter'
import type { CssClasses, CssPartDetails, CssRootPart } from './cssAdapter'
import type { CssPartName } from './cssParts'
import type { CssPartValues } from './cssStates'

/** The parts that have all they need in these values. */
type PartOf<Values> = {
    [Name in CssPartName]: Values extends CssPartValues[Name] ? Name : never
}[CssPartName]

/**
 * `buefyClass()` for a component with `setup()`. Call the result in a computed property for each
 * part.
 *
 * @remarks
 * The values have to be passed, because nothing outside of `setup()` can read them in production.
 * `getValues` is only called for an adapter.
 *
 * @example
 * ```ts
 * const buefyClass = useBuefyClass<CheckboxButtonValues>(() => ({
 *     ...props,
 *     checked: checked.value,
 *     isFocused: isFocused.value,
 * }))
 * const buttonPartClass = computed(() => buefyClass('checkbox-button', ['button', props.size]))
 * ```
 */
export function useBuefyClass<Values extends object>(getValues: () => Values) {
    const component = { $: getCurrentInstance()! }
    return <Name extends PartOf<Values>>(
        name: Name | CssRootPart,
        classes?: unknown,
        ...rest: Name extends keyof CssPartDetails
            ? [detail: CssPartDetails[Name], appClass?: unknown]
            : [detail?: undefined, appClass?: unknown]
    ): CssClasses => {
        const hasAdapter = getAdapters(component).length > 0
        const source = hasAdapter ? { ...getValues(), ...component } : component
        return buefyClass.call(source, name as 'button', classes, ...(rest as []))
    }
}
