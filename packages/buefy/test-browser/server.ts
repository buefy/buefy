import { renderToString } from 'vue/server-renderer'

import { createTestApp } from './app'

export const render = (template: string) => renderToString(createTestApp(template))
