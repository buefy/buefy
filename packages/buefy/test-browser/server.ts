import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { useTestAdapter } from '../test-adapters/use-test-adapter'
import type { AdapterName } from '../test-adapters/adapters'
import { createTestApp } from './app'

// The same as in the browser
if (process.env.TEST_ADAPTER) useTestAdapter(process.env.TEST_ADAPTER as AdapterName)

export const render = (
    template: string,
    locale?: string,
    withIcons?: boolean,
    withAdapter?: boolean,
) => renderToString(createTestApp(template, createSSRApp, locale, withIcons, withAdapter))
