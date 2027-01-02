import { normalizeClass } from 'vue'

import type { CssAdapterRunner, CssRootPart, CssAdapter } from './cssAdapter'
import type { CssAdapterFunction, CssPart, CssPartName } from './cssParts'
import { cssStates } from './cssStates'

/**
 * No adapter can take these away: every name that starts with `b-`, which is Buefy's own, and
 * `animation-content`, by which a Tooltip finds the modal around it.
 */
const KEPT = /^(b-.+|animation-content)$/

const isTone = (name: string) => name === 'light' || name === 'dark'

/** The states that are a color, and where the second name of each goes. */
const TONES: Record<string, string> = {
    type: 'tone',
    passiveType: 'passiveTone',
    closeType: 'closeTone',
}

/** Takes the `is-` from names, and splits the two of a color. */
function readState(raw: object) {
    const state: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'boolean') {
            state[key] = value
            continue
        }
        const names = normalizeClass(value)
            .split(/\s+/)
            .map((name) => name.replace(/^is-/, ''))
        // `is-light` alone is a color too
        const main = names.find((name) => !isTone(name)) ?? names[0]
        state[key] = main || undefined
        if (TONES[key]) state[TONES[key]] = names.find((name) => isTone(name) && name !== main)
    }
    return state
}

/**
 * Makes an adapter for the `cssAdapter` option.
 *
 * @remarks
 * Experimental: this can change in any release.
 *
 * The option doesn't take a plain function, because Buefy's code for adapters is behind this one:
 * an app that never calls it doesn't load that code.
 *
 * @example
 * ```ts
 * const adapter = defineCssAdapter(({ name, state }) => {
 *     switch (name) {
 *         case 'button':
 *             return ['btn', `btn-${state.type ?? 'secondary'}`, state.size === 'small' && 'btn-sm']
 *         case 'input':
 *             return 'form-control'
 *         default:
 *             return undefined
 *     }
 * })
 * app.use(Buefy, { cssAdapter: adapter })
 * ```
 * @public
 */
export function defineCssAdapter(adapter: CssAdapterFunction): CssAdapter {
    const ask = (
        vm: object,
        part: CssPartName | CssRootPart,
        classes: unknown,
        detail: unknown,
    ): unknown => {
        const root = typeof part === 'object' ? part : undefined
        const name = typeof part === 'object' ? part.name : part
        const own = normalizeClass([classes, root?.classes]).split(/\s+/).filter(Boolean)
        const raw = cssStates[name](
            vm as never,
            (root ? root.detail : detail) as never,
            root?.vm as never,
        )
        const answer = adapter({ name, state: readState(raw), classes: own } as unknown as CssPart)
        return answer == null ? undefined : [own.filter((item) => KEPT.test(item)), answer]
    }
    /*
     * In a list, because some tools merge the options of several places before Buefy gets them.
     * Lists are joined then. Of two functions, one would be lost or called as if it gave the option.
     */
    const defined: CssAdapterRunner[] = [Object.assign(ask, { isCssAdapter: true as const })]
    return defined as unknown as CssAdapter
}
