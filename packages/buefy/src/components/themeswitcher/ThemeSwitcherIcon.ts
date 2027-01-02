import { h, type ComponentPublicInstance, type FunctionalComponent, type Slot } from 'vue'

import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import BIcon from '../icon/Icon.vue'

export interface ThemeSwitcherOption {
    value: string
    label: string
    iconProps: { icon?: string; pack?: string; alias?: string }
}

/*
 * The icon of a theme: the content of the `icon` slot in the box of an icon, or else a `BIcon`.
 * Only `BThemeSwitcher` uses it.
 */
const ThemeSwitcherIcon: FunctionalComponent<{
    option: ThemeSwitcherOption
    content?: Slot
    /** The theme switcher, which has the states for a CSS adapter. */
    owner: Pick<ComponentPublicInstance, '$'>
}> = ({ option, content, owner }) => {
    const [part, size] = ['theme-switcher.icon', 'is-small'] as const
    if (!content) {
        return h(BIcon, {
            ...getRootPartAttrs(owner, part, undefined),
            ...option.iconProps,
            size,
            'aria-hidden': 'true',
        })
    }
    return h(
        'span',
        {
            // the states of an icon come from a `BIcon`, which isn't here
            class: buefyClass.call(
                { $: owner.$, size } as typeof owner,
                { name: part, classes: undefined, vm: owner },
                ['icon', size],
            ),
            'aria-hidden': 'true',
        },
        content({ value: option.value, label: option.label }),
    )
}

ThemeSwitcherIcon.props = ['option', 'content', 'owner']
ThemeSwitcherIcon.displayName = 'BThemeSwitcherIcon'

export default ThemeSwitcherIcon
