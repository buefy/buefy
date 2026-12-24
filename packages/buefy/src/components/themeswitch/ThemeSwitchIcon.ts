import { h, type FunctionalComponent, type Slot } from 'vue'

import BIcon from '../icon/Icon.vue'

export interface ThemeSwitchOption {
    value: string
    label: string
    iconProps: { icon?: string; pack?: string; alias?: string }
}

/*
 * The icon of a theme: the content of the `icon` slot in the box of an icon, or else a `BIcon`.
 * Only `BThemeSwitch` uses it.
 */
const ThemeSwitchIcon: FunctionalComponent<{ option: ThemeSwitchOption; content?: Slot }> = ({
    option,
    content,
}) =>
    content
        ? h(
              'span',
              { class: 'icon is-small', 'aria-hidden': 'true' },
              content({ value: option.value, label: option.label }),
          )
        : h(BIcon, { ...option.iconProps, size: 'is-small', 'aria-hidden': 'true' })

ThemeSwitchIcon.props = ['option', 'content']
ThemeSwitchIcon.displayName = 'BThemeSwitchIcon'

export default ThemeSwitchIcon
