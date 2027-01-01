import type { CssRootPart, PartComponent } from './cssAdapter'
import type { CssAdapter, CssPartName } from './cssParts'

/**
 * The way from `buefyClass()` to the code that asks an adapter. Empty until something sets options,
 * and then filled by `enableCssAdapters()` in `cssAnswer.ts`.
 *
 * @remarks
 * For the same reasons as `iconHook.ts`: `buefyClass()` is in the bundle of every app, and an app
 * that imports single components and sets no options can't have an adapter.
 */
export const cssHook: {
    /** The adapters of the option, or `undefined` if there is none that works. */
    listOf?: (option: CssAdapter | CssAdapter[]) => CssAdapter[] | undefined
    /** What `buefyClass()` returns if there are adapters. */
    answer?: (
        adapters: CssAdapter[],
        vm: PartComponent,
        name: CssPartName | CssRootPart,
        classes: unknown,
        ownState?: object,
        appClass?: unknown,
    ) => unknown
} = {}
