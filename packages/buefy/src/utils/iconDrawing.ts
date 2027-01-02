import { h, resolveDynamicComponent } from 'vue'
import type { VNode } from 'vue'

import { iconHook } from './iconHook'
import type { DrawnIcon, IconProps } from './iconHook'
import { ownValue } from './iconAdapters'
import type { IconAdapter, IconMeaning, IconRendering, IconRequest } from './iconAdapters'

/**
 * What the Material Design names mean that Buefy's components ask for.
 *
 * @remarks
 * The components keep asking by these names, so their templates and the icon fonts need no change.
 * A name that isn't here is the choice of an app, such as `icon-prev="arrow-left"`, and has no
 * meaning for an adapter. The first name of a meaning is the one that an icon pack gets for it.
 */
const meanings: Record<string, IconMeaning> = {
    'chevron-left': 'previous',
    'chevron-right': 'next',
    'arrow-up': 'sortAscending',
    check: 'success',
    'check-circle': 'success',
    'alert-circle': 'danger',
    'alert-circle-outline': 'danger',
    alert: 'warning',
    information: 'info',
    eye: 'passwordShow',
    'eye-off': 'passwordHide',
    plus: 'plus',
    minus: 'minus',
    close: 'close',
    'close-circle': 'clear',
    delete: 'delete',
    'menu-right': 'expand',
    'menu-down': 'collapse',
    loading: 'loading',
    'folder-outline': 'folder',
    'folder-open-outline': 'folderOpen',
    'file-outline': 'file',
    star: 'star',
}

/**
 * What the keys of `iconAliases` mean that Buefy's components ask for with `alias`.
 *
 * @remarks
 * So that an adapter has one list for all of Buefy's icons. `menu-down` as a name is the open node
 * of a tree, and `menuDown` as an alias is the arrow of a dropdown.
 */
const aliasMeanings: Record<string, IconMeaning> = {
    menuDown: 'dropdown',
    themeLight: 'themeLight',
    themeDark: 'themeDark',
    themeSystem: 'themeSystem',
    themeCustom: 'themeCustom',
}

/** The meaning of a Material Design name that a component of Buefy asks for, if it has one. */
const meaningOf = (materialName: string) => ownValue(meanings, materialName)

/** The meaning of a key of `iconAliases` that a component of Buefy asks for, if it has one. */
const meaningOfAlias = (alias: string) => ownValue(aliasMeanings, alias)

/** The key of `iconAliases` for a meaning that only an alias has, such as `dropdown`. */
const aliasOfMeaning = (meaning: IconMeaning): string | undefined =>
    Object.keys(aliasMeanings).find((alias) => aliasMeanings[alias] === meaning)

/**
 * The Material Design name of a meaning, which the icon packs know. For `meaning` without `icon`,
 * when no adapter answers. Empty for a meaning that only an alias has.
 */
const materialNameOf = (meaning: IconMeaning): string =>
    Object.keys(meanings).find((name) => meanings[name] === meaning) ?? ''

/**
 * The classes that `BIcon` sets for what an adapter answered. `_icon.scss` has the same names.
 *
 * @remarks
 * The two `points` classes go on the icon itself and only have to contain the side: the styles of
 * Pagination, Steps, Carousel, Table and Tree turn such an icon around in right-to-left pages, as
 * they do for `mdi-chevron-left` (`utils/_mirror.scss`).
 */
const iconClasses = {
    adapter: 'has-adapter-icon',
    stroke: 'has-stroke-icon',
    spin: 'has-spinning-icon',
    left: 'b-icon-points-left',
    right: 'b-icon-points-right',
} as const

/** The meanings that point to a side, and to which one in a left-to-right page. */
const sides: Partial<Record<IconMeaning, 'left' | 'right'>> = {
    previous: 'left',
    next: 'right',
    expand: 'right',
}

/** The class for an icon of an adapter that points to a side, see {@link iconClasses}. */
const sideClassOf = (meaning: IconMeaning | undefined) => {
    const side = meaning && sides[meaning]
    return side && iconClasses[side]
}

/** What the adapters are asked. */
const requestOf = ({ icon, alias, pack, size, both, meaning: own }: IconProps): IconRequest => {
    let meaning: IconMeaning | undefined
    if (icon) {
        // a name that Buefy doesn't use is the choice of the app, and has no meaning
        const ofName = meaningOf(icon)
        if (both || ofName === own) meaning = ofName
    } else {
        meaning = own ?? (alias ? meaningOfAlias(alias) : undefined)
    }
    return { meaning, name: icon ?? '', alias, pack, size }
}

/**
 * Whether an adapter answered with something that can be drawn.
 *
 * @remarks
 * An adapter without types easily answers `{ component: map[name] }` for a name that its map
 * doesn't have. That is "I don't have it" and not an empty icon, so the next adapter is asked.
 */
const isUsable = (rendering: unknown): rendering is IconRendering => {
    if (!rendering || typeof rendering !== 'object') return false
    const { path, component, use, class: classes } = rendering as Record<string, unknown>
    return !!(path || component || use) || classes != null
}

/** Makes the icon. The order of the attributes is the one that they have in the HTML. */
const render = (rendering: IconRendering, className: unknown): VNode => {
    const hidden = { 'aria-hidden': 'true' }
    if ('path' in rendering) {
        return h(
            'svg',
            {
                viewBox: rendering.viewBox || '0 0 24 24',
                xmlns: 'http://www.w3.org/2000/svg',
                class: className,
                ...hidden,
            },
            [h('path', { fill: 'currentColor', d: rendering.path })],
        )
    }
    if ('component' in rendering) {
        const { component, props } = rendering
        // a name is looked up in the app, so this has to run while `BIcon` renders
        return h(resolveDynamicComponent(component) as string, {
            ...props,
            ...hidden,
            class: props?.class ? [props.class, className] : className,
        })
    }
    if ('use' in rendering) {
        return h(
            'svg',
            {
                viewBox: rendering.viewBox || '0 0 24 24',
                // For a symbol that is drawn with lines, which has no place for these. As
                // attributes, any style of the app wins.
                ...(rendering.stroke && {
                    fill: 'none',
                    stroke: 'currentColor',
                    'stroke-width': '2',
                }),
                class: className,
                ...hidden,
            },
            [h('use', { href: rendering.use })],
        )
    }
    return h('i', { class: [rendering.class, className], ...hidden }, rendering.text)
}

/** Asks the adapters in order. `undefined` if none has the icon: `BIcon` then draws it as before. */
const draw = (
    adapters: IconAdapter | IconAdapter[] | null | undefined,
    props: IconProps,
): DrawnIcon | undefined => {
    const request = requestOf(props)
    for (const adapter of Array.isArray(adapters) ? adapters : [adapters]) {
        // a list may have empty places, as `[dark && darkIcons, buefyIcons]` has
        const rendering = adapter && adapter(request)
        if (isUsable(rendering)) {
            const side = sideClassOf(request.meaning)
            const stroke = 'stroke' in rendering && !!rendering.stroke
            const spinning = request.meaning === 'loading'
            return {
                boxClasses: [
                    iconClasses.adapter,
                    stroke && iconClasses.stroke,
                    spinning && iconClasses.spin,
                ],
                stroke,
                spinning,
                render: () =>
                    render(rendering, side ? [props.customClass, side] : props.customClass),
            }
        }
    }
    return undefined
}

/**
 * Gives `BIcon` what it needs for the `icons` option and for `meaning`, see `iconHook.ts`.
 *
 * @remarks
 * Called by every function that sets options (`setAppOptions()`, `setSharedOptions()`), so by
 * `app.use(Buefy)`, `BuefyOptions`, `$buefy.config` and `ConfigProgrammatic`. Calling it again
 * changes nothing. Code that puts options into `config` in another way, as some tests do, has to
 * call it too.
 */
export const enableIconDrawing = () => {
    iconHook.draw = draw
    iconHook.nameOf = materialNameOf
    iconHook.aliasOf = aliasOfMeaning
}
