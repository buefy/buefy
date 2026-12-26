import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { createTestApp } from './app'

export const render = (template: string, locale?: string) =>
    renderToString(createTestApp(template, createSSRApp, locale))
