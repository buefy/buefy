import { cloneVNode, isVNode } from 'vue'
import type { VNode, VNodeArrayChildren } from 'vue'

import { looseEqual } from './looseEqual'

/** The value that `v-model` compares: without a `value`, an option has its text as the value. */
const valueOf = ({ props, children }: VNode) =>
    props && 'value' in props
        ? props.value
        : typeof children === 'string'
          ? children.trim()
          : undefined

/**
 * Adds `selected` to the options that `v-model` selects, for a `<select>` whose options are in a
 * slot.
 *
 * @remarks
 * Only for a server, where Vue adds it to nothing but the options in the template of the
 * `<select>`. In the browser, `v-model` selects them itself. Options that another component in the
 * slot renders are not found.
 */
export function markSelected(
    children: VNodeArrayChildren,
    modelValue: unknown,
    multiple: boolean,
): VNodeArrayChildren {
    const isSelected = (value: unknown) => {
        if (!multiple) return looseEqual(value, modelValue)
        const values = Array.isArray(modelValue) || modelValue instanceof Set ? [...modelValue] : []
        return values.some((item) => looseEqual(item, value))
    }
    const mark = (child: VNodeArrayChildren[number]): VNodeArrayChildren[number] => {
        if (Array.isArray(child)) return child.map(mark)
        if (!isVNode(child)) return child
        if (child.type === 'option') {
            return isSelected(valueOf(child)) ? cloneVNode(child, { selected: true }) : child
        }
        // `v-for` and `<optgroup>`
        if (!Array.isArray(child.children)) return child
        const copy = cloneVNode(child)
        copy.children = child.children.map(mark)
        return copy
    }
    return children.map(mark)
}
