import { createSSRApp, h } from 'vue'

import type { CssAdapter } from '../../src'
import { setAppOptions } from '../../src/utils/appConfig'
import { defineCssAdapter } from '../../src/utils/defineCssAdapter'
import SetupCheckboxButton from './SetupCheckboxButton.vue'

export const createTestApp = (adapter?: CssAdapter) => {
    const app = createSSRApp({
        render: () => h(SetupCheckboxButton, { type: 'is-danger' }, () => 'Text'),
    })
    setAppOptions(app, adapter ? { cssAdapter: defineCssAdapter(adapter) } : {})
    return app
}
