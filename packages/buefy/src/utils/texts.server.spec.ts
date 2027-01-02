// @vitest-environment node
import { expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy from '../index'
import type { BuefyTextOptions } from '../index'

it('answers visitors in their own languages at the same time', async () => {
    const render = (texts?: BuefyTextOptions) => {
        const app = createSSRApp({
            // continues after the other apps have been installed
            async setup() {
                await new Promise((resolve) => setTimeout(resolve))
            },
            template: `<b-tree :data="[]" /><b-pagination simple :total="30" :per-page="10" />`,
        })
        return renderToString(app.use(Buefy, { texts }))
    }
    // as from a file, or from the settings of Nuxt
    const german: BuefyTextOptions = JSON.parse(
        '{ "tree": { "empty": "Keine Daten" }, "pagination": { "items": "{first} bis {last} von {total}" } }',
    )
    const french: BuefyTextOptions = { tree: { empty: 'Aucune donnée' } }
    const pages = await Promise.all([render(german), render(french), render()])
    expect(
        pages.map((html) => html.match(/<li class="b-tree-empty[ "][^>]*>(.*?)<\/li>/)![1]),
    ).toEqual(
        ['Keine Daten', 'Aucune donnée', 'No data'].map((text) => expect.stringContaining(text)),
    )
    expect(pages.map((html) => html.match(/<small[^>]*>(.*?)<\/small>/)![1].trim())).toEqual([
        '1 bis 10 von 30',
        '1-10 / 30',
        '1-10 / 30',
    ])
})
