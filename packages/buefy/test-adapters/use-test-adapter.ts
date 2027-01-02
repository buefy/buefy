import { ConfigProgrammatic, defineCssAdapter } from '../src'
import { adapters, type AdapterName } from './adapters'
import { markParts } from './mark-parts'

/** Every app starts with the shared options, so the tests don't have to know about the adapter. */
export const useTestAdapter = (name: AdapterName) =>
    ConfigProgrammatic.setOptions({ cssAdapter: defineCssAdapter(markParts(adapters[name])) })
