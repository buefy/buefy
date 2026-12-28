import { getConfig } from './appConfig'
import type { IconAliases, IconAlias } from './config'
import type { App } from 'vue'

/*! Icon paths: Material Design Icons (pictogrammers.com), Apache-2.0, see THIRD-PARTY-NOTICES.md of buefy */

// Checkmark and indeterminate paths use viewBox "0 0 1 1" (extracted from _functions.scss).
// All other paths use viewBox "0 0 24 24" (MDI standard). The license asks for a notice where the
// paths go, so the comment with `!` is there twice: see `buefyIcons.ts` for why.

const defaultIconAliases: IconAliases =
    /*! Icon paths: Material Design Icons (pictogrammers.com), Apache-2.0, see THIRD-PARTY-NOTICES.md of buefy */ {
        checkboxOn: {
            type: 'svg',
            viewBox: '0 0 1 1',
            path: 'M 0.04038059,0.6267767 0.14644661,0.52071068 0.42928932,0.80355339 0.3232233,0.90961941 z M 0.21715729,0.80355339 0.85355339,0.16715729 0.95961941,0.2732233 0.3232233,0.90961941 z',
        },
        checkboxIndeterminate: {
            type: 'svg',
            viewBox: '0 0 1 1',
            path: 'M 0.15,0.4 L 0.85,0.4 L 0.85,0.6 L 0.15,0.6 Z',
        },
        chevronLeft: {
            type: 'svg',
            path: 'M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z',
        },
        chevronRight: {
            type: 'svg',
            path: 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z',
        },
        chevronDown: {
            type: 'svg',
            path: 'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z',
        },
        chevronUp: {
            type: 'svg',
            path: 'M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z',
        },
        menuDown: {
            type: 'svg',
            path: 'M7,10L12,15L17,10H7Z',
        },
        menuUp: {
            type: 'svg',
            path: 'M7,14L12,9L17,14H7Z',
        },
        check: {
            type: 'svg',
            path: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
        },
        alertCircle: {
            type: 'svg',
            path: 'M13,13H11V7H13M13,17H11V15H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z',
        },
        alert: {
            type: 'svg',
            path: 'M13,14H11V10H13M13,18H11V16H13M1,21H23L12,2L1,21Z',
        },
        information: {
            type: 'svg',
            path: 'M13,9H11V7H13M13,17H11V11H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z',
        },
        close: {
            type: 'svg',
            path: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
        },
        closeCircle: {
            type: 'svg',
            path: 'M12,2C17.53,2 22,6.47 22,12C22,17.53 17.53,22 12,22C6.47,22 2,17.53 2,12C2,6.47 6.47,2 12,2M15.59,7L12,10.59L8.41,7L7,8.41L10.59,12L7,15.59L8.41,17L12,13.41L15.59,17L17,15.59L13.41,12L17,8.41L15.59,7Z',
        },
        eye: {
            type: 'svg',
            path: 'M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z',
        },
        eyeOff: {
            type: 'svg',
            path: 'M11.83,9L15,12.16C15,12.11 15,12.05 15,12A3,3 0 0,0 12,9C11.94,9 11.89,9 11.83,9M7.53,9.8L9.08,11.35C9.03,11.56 9,11.77 9,12A3,3 0 0,0 12,15C12.22,15 12.44,14.97 12.65,14.92L14.2,16.47C13.53,16.8 12.79,17 12,17A5,5 0 0,1 7,12C7,11.21 7.2,10.47 7.53,9.8M2,4.27L4.28,6.55L4.73,7C3.08,8.3 1.78,10 1,12C2.73,16.39 7,19.5 12,19.5C13.55,19.5 15.03,19.18 16.38,18.6L16.81,19L19.73,22L21,20.73L3.27,3M12,7A5,5 0 0,1 17,12C17,12.64 16.87,13.26 16.64,13.82L19.57,16.75C21.07,15.5 22.27,13.86 23,12C21.27,7.61 17,4.5 12,4.5C10.6,4.5 9.26,4.75 8,5.2L10.17,7.35C10.74,7.13 11.35,7 12,7Z',
        },
        themeLight: {
            type: 'svg',
            path: 'M3.55 19.09L4.96 20.5L6.76 18.71L5.34 17.29M12 6C8.69 6 6 8.69 6 12S8.69 18 12 18 18 15.31 18 12C18 8.68 15.31 6 12 6M20 13H23V11H20M17.24 18.71L19.04 20.5L20.45 19.09L18.66 17.29M20.45 5L19.04 3.6L17.24 5.39L18.66 6.81M13 1H11V4H13M6.76 5.39L4.96 3.6L3.55 5L5.34 6.81L6.76 5.39M1 13H4V11H1M13 20H11V23H13',
        },
        themeDark: {
            type: 'svg',
            path: 'M2 12A10 10 0 0 0 15 21.54A10 10 0 0 1 15 2.46A10 10 0 0 0 2 12Z',
        },
        themeSystem: {
            type: 'svg',
            path: 'M21,16H3V4H21M21,2H3C1.89,2 1,2.89 1,4V16A2,2 0 0,0 3,18H10V20H8V22H16V20H14V18H21A2,2 0 0,0 23,16V4C23,2.89 22.1,2 21,2Z',
        },
        themeCustom: {
            type: 'svg',
            path: 'M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z',
        },
    }

/**
 * The icon aliases of an app: the built-in ones and its `iconAliases` option.
 *
 * @param app - The app, or `this.$.appContext` in a component. Without it, these are the aliases of
 * all apps merged, and on a server only those of `ConfigProgrammatic.setOptions()`.
 */
export function getIconAliases(app: Pick<App, 'config'> | undefined): IconAliases
// Last, because TypeScript uses the last one for a callback. With one optional parameter instead,
// `names.map(resolveAlias)` would be an error: `map` passes the index.
export function getIconAliases(): IconAliases
export function getIconAliases(app?: Pick<App, 'config'>): IconAliases {
    const { iconAliases } = getConfig(app)
    if (iconAliases) {
        return { ...defaultIconAliases, ...iconAliases } as IconAliases
    }
    return defaultIconAliases
}

/**
 * One of the aliases of {@link getIconAliases}, or `undefined` if there is none with this name.
 *
 * @param app - The same as for {@link getIconAliases}. Anything that isn't an app is ignored.
 */
export function resolveAlias(
    name: string,
    app: Pick<App, 'config'> | undefined,
): IconAlias | undefined
export function resolveAlias(name: string): IconAlias | undefined
export function resolveAlias(name: string, app?: Pick<App, 'config'>): IconAlias | undefined {
    // without `getIconAliases()`, which copies all of them: every icon and checkbox calls this
    const { iconAliases } = getConfig(app)
    const isOwn = iconAliases && Object.prototype.hasOwnProperty.call(iconAliases, name)
    return (isOwn ? (iconAliases as IconAliases) : defaultIconAliases)[name]
}

export default defaultIconAliases
