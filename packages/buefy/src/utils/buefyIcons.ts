import defaultIconAliases from './iconAliases'
import { ownValue } from './iconAdapters'
import type { IconAdapter, IconMeaning } from './iconAdapters'
import type { SvgIconAlias } from './config'

const alias = (name: string) => (defaultIconAliases[name] as SvgIconAlias).path

/*! Icon paths: Material Design Icons (pictogrammers.com), Apache-2.0, see THIRD-PARTY-NOTICES.md of buefy */

/**
 * The paths of Buefy's own icons, on 24 by 24.
 *
 * @remarks
 * The ones that `iconAliases` already has are taken from there, so that no path is in a bundle
 * twice. The license asks for a notice where the paths go, so the comment with `!` is there
 * twice: esbuild only keeps one before a statement in a minified bundle, and terser loses that
 * one when it joins declarations, but keeps one inside the statement.
 */
const byMeaning: Record<IconMeaning, string> =
    /*! Icon paths: Material Design Icons (pictogrammers.com), Apache-2.0, see THIRD-PARTY-NOTICES.md of buefy */ {
        previous: /* @__PURE__ */ alias('chevronLeft'),
        next: /* @__PURE__ */ alias('chevronRight'),
        success: /* @__PURE__ */ alias('check'),
        danger: /* @__PURE__ */ alias('alertCircle'),
        warning: /* @__PURE__ */ alias('alert'),
        info: /* @__PURE__ */ alias('information'),
        passwordShow: /* @__PURE__ */ alias('eye'),
        passwordHide: /* @__PURE__ */ alias('eyeOff'),
        close: /* @__PURE__ */ alias('close'),
        clear: /* @__PURE__ */ alias('closeCircle'),
        collapse: /* @__PURE__ */ alias('menuDown'),
        dropdown: /* @__PURE__ */ alias('menuDown'),
        themeLight: /* @__PURE__ */ alias('themeLight'),
        themeDark: /* @__PURE__ */ alias('themeDark'),
        themeSystem: /* @__PURE__ */ alias('themeSystem'),
        themeCustom: /* @__PURE__ */ alias('themeCustom'),
        expand: 'M10,17L15,12L10,7V17Z',
        sortAscending: 'M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z',
        plus: 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z',
        minus: 'M19,13H5V11H19V13Z',
        delete: 'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z',
        loading: 'M12,4V2A10,10 0 0,0 2,12H4A8,8 0 0,1 12,4Z',
        folder: 'M20,18H4V8H20M20,6H12L10,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8C22,6.89 21.1,6 20,6Z',
        folderOpen:
            'M6.1,10L4,18V8H21A2,2 0 0,0 19,6H12L10,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H19C19.9,20 20.7,19.4 20.9,18.5L23.2,10H6.1M19,18H6L7.6,12H20.6L19,18Z',
        file: 'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z',
        star: 'M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z',
    }

/**
 * The Material Design names that look different from the first icon of their meaning. A success
 * message keeps its circle, which the check of an input doesn't have.
 */
const byName: Record<string, string> = {
    'check-circle':
        'M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z',
    'alert-circle-outline':
        'M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z',
}

/**
 * The adapter for Buefy's built-in icons, which need no icon font: `icons: buefyIcons`.
 *
 * @remarks
 * Answers only for the icons of Buefy's own controls that the app didn't choose, and draws the
 * shape that the icon font has there. Icons that the app names itself go to the next adapter, or
 * to the icon pack as before. Put it last in a list, so that it only fills what the other adapters
 * don't have.
 */
export const buefyIcons: IconAdapter = ({ meaning, name }) => {
    // `meaning` can be any string of a template, also `constructor`
    const path = ownValue(byName, name) ?? (meaning && ownValue(byMeaning, meaning))
    return meaning && path ? { path } : null
}
