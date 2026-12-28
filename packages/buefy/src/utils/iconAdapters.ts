import type { Component } from 'vue'

/**
 * What one of the icons in Buefy's own controls means.
 *
 * @remarks
 * An adapter that knows these names gives every control of Buefy an icon. A name says which shape
 * is needed: `sortAscending` points up, and the table turns it for the other order.
 */
export type IconMeaning =
    | 'previous'
    | 'next'
    | 'sortAscending'
    | 'success'
    | 'danger'
    | 'warning'
    | 'info'
    | 'passwordShow'
    | 'passwordHide'
    | 'plus'
    | 'minus'
    | 'close'
    | 'clear'
    | 'delete'
    | 'expand'
    | 'collapse'
    | 'loading'
    | 'folder'
    | 'folderOpen'
    | 'file'
    | 'star'
    | 'dropdown'
    | 'themeLight'
    | 'themeDark'
    | 'themeSystem'
    | 'themeCustom'

/**
 * What a component asks an adapter for.
 *
 * @remarks
 * A later version of Buefy can add fields. They will be optional, so an adapter that doesn't know
 * them keeps working.
 */
export interface IconRequest {
    /**
     * Set for an icon of Buefy's own controls that the app didn't choose: what it means.
     * `name` is then the Material Design name, or empty.
     */
    meaning?: IconMeaning
    /** The name as the app wrote it. Empty if only `alias` is set. */
    name: string
    /** A key of the `iconAliases` option, from the `alias` prop. */
    alias?: string
    /** The `pack` prop, if the app set it. Use it to answer only for your own pack. */
    pack?: string
    /** `is-small`, `is-medium` or `is-large`. Buefy sizes the box, so most adapters ignore it. */
    size?: string
}

/**
 * What an adapter answers: a description, which `BIcon` renders.
 *
 * @remarks
 * There is no form for a string of HTML, on purpose: Buefy never passes text of an adapter to
 * `innerHTML`. An SVG as a string needs a component of the app, which then answers for it.
 *
 * - `path`: the `d` of one `<path>`, filled with the text color. Join several paths into one string.
 * - `component`: any Vue component, with its props. A name works if the app registered it.
 * - `use`: the address of a `<symbol>`, such as `/icons.svg#close` or `#close`.
 * - `class`: an icon font. `text` is for fonts that use ligatures.
 *
 * `stroke` is for icons that are drawn with lines, such as Lucide: Buefy's styles fill an SVG and
 * remove its stroke otherwise.
 */
export type IconRendering =
    | { path: string; viewBox?: string }
    | { component: Component | string; props?: Record<string, unknown>; stroke?: boolean }
    | { use: string; viewBox?: string; stroke?: boolean }
    | { class: string | string[]; text?: string }

/**
 * Connects one source of icons to Buefy.
 *
 * @remarks
 * Answer `null` or `undefined` for an icon that you don't have: the next adapter is asked, and at
 * the end Buefy's icon packs. Must not wait for anything, and must give the same answer on the
 * server and in the browser. `BIcon` calls it while rendering, so reading a `ref` in it makes the
 * icons follow that `ref`.
 */
export type IconAdapter = (request: IconRequest) => IconRendering | null | undefined

/** Only the keys of the map itself: a name can be any string of a template, also `constructor`. */
export const ownValue = <T>(map: Record<string, T>, key: string): T | undefined =>
    Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined

/** The key that a map of icons has for a request: the name of the app first, then the meaning. */
const lookUp = <T>(
    icons: Record<string, T>,
    { name, meaning, alias }: IconRequest,
): T | undefined => {
    for (const key of [name, meaning, alias]) {
        const icon = key ? ownValue(icons, key) : undefined
        if (icon !== undefined) return icon
    }
    return undefined
}

/**
 * An adapter for SVG paths, such as the ones of `@mdi/js`.
 *
 * @param icons - The `d` of a path for each name. Use the names of {@link IconMeaning} for the
 * icons of Buefy's controls: an editor completes them, and none of them is needed.
 * @param viewBox - For paths that aren't drawn on 24 by 24.
 */
export const pathIcons =
    (
        icons: Partial<Record<IconMeaning, string>> & Record<string, string>,
        viewBox?: string,
    ): IconAdapter =>
    (request) => {
        const path = lookUp(icons, request)
        return path ? { path, viewBox } : null
    }

/**
 * An adapter for icons that are Vue components, such as the ones of Lucide, Tabler or Heroicons,
 * or SVG files that the build turns into components.
 *
 * @param options - `props` go to every icon. Set `stroke` for icons that are drawn with lines.
 */
export const componentIcons =
    (
        icons: Partial<Record<IconMeaning, Component>> & Record<string, Component>,
        options: { props?: Record<string, unknown>; stroke?: boolean } = {},
    ): IconAdapter =>
    (request) => {
        const component = lookUp(icons, request)
        return component ? { component, ...options } : null
    }
