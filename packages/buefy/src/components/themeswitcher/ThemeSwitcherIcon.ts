import { h, type FunctionalComponent, type Slot } from 'vue'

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
const ThemeSwitcherIcon: FunctionalComponent<{ option: ThemeSwitcherOption; content?: Slot }> = ({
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

ThemeSwitcherIcon.props = ['option', 'content']
ThemeSwitcherIcon.displayName = 'BThemeSwitcherIcon'

export default ThemeSwitcherIcon
