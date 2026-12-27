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

const faIcons = (config: BuefyConfig): InternalIconPack => {
    const faIconPrefix = config.defaultIconComponent ? '' : 'fa-'
    return {
        sizes: {
            default: null,
            'is-small': null,
            'is-medium': faIconPrefix + 'lg',
            'is-large': faIconPrefix + '2x',
        },
        iconPrefix: faIconPrefix,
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
    }
}

/** The icon packs of an app: the built-in ones and its `customIconPacks`. */
const getIcons = (config: BuefyConfig): Record<string, IconPack> => {
    let icons: Record<string, IconPack> = {
        mdi: mdiIcons,
        fa: faIcons(config),
        fas: faIcons(config),
        far: faIcons(config),
        fad: faIcons(config),
        fab: faIcons(config),
        fal: faIcons(config),
        'fa-solid': faIcons(config),
        'fa-regular': faIcons(config),
        'fa-light': faIcons(config),
        'fa-thin': faIcons(config),
        'fa-duotone': faIcons(config),
        'fa-brands': faIcons(config),
    }

    if (config.customIconPacks) {
        icons = merge<Record<string, IconPack>>(icons, config.customIconPacks, true)
    }

    return icons
}

export default getIcons
