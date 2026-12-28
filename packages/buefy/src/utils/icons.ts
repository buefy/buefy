import type { BuefyConfig, IconPack } from '../utils/config'
import { merge } from '../utils/helpers'

/*
 * Internally used {@link IconPack} type.
 *
 * @internal
 */
export type InternalIconPack = IconPack & {
    /* Maps icon names to equivalent ones in MDI. */
    internalIcons: Record<string, string>
}

const mdiIcons: IconPack = {
    sizes: {
        default: 'mdi-24px',
        'is-small': null,
        'is-medium': 'mdi-36px',
        'is-large': 'mdi-48px',
    },
    iconPrefix: 'mdi-',
}

const faIcons = (prefix: string): InternalIconPack => ({
    sizes: {
        default: null,
        'is-small': null,
        'is-medium': prefix + 'lg',
        'is-large': prefix + '2x',
    },
    iconPrefix: prefix,
    internalIcons: {
        information: 'info-circle',
        alert: 'exclamation-triangle',
        'alert-circle': 'exclamation-circle',
        'chevron-right': 'angle-right',
        'chevron-left': 'angle-left',
        'chevron-down': 'angle-down',
        'eye-off': 'eye-slash',
        'menu-down': 'caret-down',
        'menu-up': 'caret-up',
        'close-circle': 'times-circle',
        // Tree
        'menu-right': 'caret-right',
        'folder-outline': 'folder',
        'folder-open-outline': 'folder-open',
        'file-outline': 'file',
        'alert-circle-outline': 'exclamation-circle',
        loading: 'spinner',
    },
})

const faCssIcons = /* #__PURE__ */ faIcons('fa-')

/** An icon component, such as the one of Font Awesome, adds the prefix itself. */
const faComponentIcons = /* #__PURE__ */ faIcons('')

const FA_PACKS = [
    'fa',
    'fas',
    'far',
    'fad',
    'fab',
    'fal',
    'fa-solid',
    'fa-regular',
    'fa-light',
    'fa-thin',
    'fa-duotone',
    'fa-brands',
]

/**
 * One icon pack of an app: a built-in one, with what `customIconPacks` changes, or one that only
 * the app has.
 *
 * @remarks
 * Every icon calls this, so it only makes a new object for a pack that the app changes. The others
 * are shared: don't change the result.
 */
export const getIconPack = (config: BuefyConfig, name: string): IconPack | undefined => {
    const builtIn =
        name === 'mdi'
            ? mdiIcons
            : FA_PACKS.includes(name)
              ? config.defaultIconComponent
                  ? faComponentIcons
                  : faCssIcons
              : undefined
    const custom = config.customIconPacks
    if (!custom || !Object.prototype.hasOwnProperty.call(custom, name)) return builtIn
    return merge<Record<string, IconPack>>(
        builtIn ? { [name]: builtIn } : {},
        { [name]: custom[name] },
        true,
    )[name]
}
