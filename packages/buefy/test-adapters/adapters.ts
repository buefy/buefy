import type { CssAdapterFunction } from '../src'

/**
 * The adapters that the tests can run with, such as `TEST_ADAPTER=plain npm run unit`.
 *
 * @remarks
 * What a test has to do differently for one of them is in `overrides.ts`.
 */
export const adapters = {
    /** Gives no classes at all. It finds a script or a test that needs a class of Bulma. */
    plain: () => '',
} satisfies Record<string, CssAdapterFunction>

export type AdapterName = keyof typeof adapters
