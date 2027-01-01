import type { VNode } from 'vue'

import type { IconAdapter, IconMeaning } from './iconAdapters'

/** The props of `BIcon` that matter for an adapter. */
export interface IconProps {
    icon?: string
    alias?: string
    pack?: string
    size?: string
    both?: boolean
    meaning?: IconMeaning
    customClass?: string
}

/** What an adapter answered, ready for `BIcon`. */
export interface DrawnIcon {
    /** For the box around the icon. */
    boxClasses: unknown[]
    /** Drawn with lines. */
    stroke: boolean
    /** Turns, because something is loading. */
    spinning: boolean
    /** Makes the icon itself. Call it while rendering, and each time, as Vue needs new nodes. */
    render: () => VNode
}

/**
 * The way from `BIcon` to the code that draws what an adapter answers. Empty until something sets
 * options, and then filled by `enableIconDrawing()` in `iconDrawing.ts`.
 *
 * @remarks
 * `BIcon` is in the bundle of every app, and most of them never set the `icons` option. So `BIcon`
 * doesn't import that code. The functions that set options do, because the option can't be there
 * without them. An app that imports single components and sets no options has none of it.
 *
 * It holds functions that are the same for every app and keep nothing, so several apps and the
 * requests of a server can share it. Each copy of the library has its own, like its own options
 * (`stateKey` in `appConfig.ts`), so the two always match.
 */
export const iconHook: {
    draw?: (
        adapters: IconAdapter | IconAdapter[] | null | undefined,
        props: IconProps,
    ) => DrawnIcon | undefined
    /** The Material Design name of a meaning, or an empty text. */
    nameOf?: (meaning: IconMeaning) => string
    /** The key of `iconAliases` for a meaning that no Material Design name has. */
    aliasOf?: (meaning: IconMeaning) => string | undefined
} = {}
