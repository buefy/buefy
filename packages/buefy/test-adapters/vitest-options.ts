import type { ViteUserConfig } from 'vitest/config'

import { adapters, type AdapterName } from './adapters'

type TestOptions = NonNullable<ViteUserConfig['test']>

const adapter = process.env.TEST_ADAPTER as AdapterName | undefined
if (adapter && !adapters[adapter]) {
    throw new Error(`TEST_ADAPTER has to be one of: ${Object.keys(adapters).join(', ')}`)
}

/** Runs the tests with a CSS adapter, if `TEST_ADAPTER` has the name of one. */
export const adapterOptions: TestOptions = adapter
    ? {
          provide: { cssAdapter: adapter },
          setupFiles: ['test-adapters/setup.ts'],
          snapshotEnvironment: 'test-adapters/snapshots.ts',
      }
    : {}

/** These set an adapter themselves, or check what happens without one. */
export const filesWithOwnAdapter = [
    'src/utils/cssAdapter*.spec.ts',
    'src/components/autocomplete/AutocompleteAdapter.spec.ts',
    'test-browser/adapter-behavior.spec.ts',
    'test-browser/without-classes.spec.ts',
]

export const adapterExcludes = adapter ? filesWithOwnAdapter : []

declare module 'vitest' {
    interface ProvidedContext {
        cssAdapter?: AdapterName
    }
}
