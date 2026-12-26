import axe from 'axe-core'
import { expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import './no-animations.css'

const types = ['is-dark', 'is-light', 'is-link', 'is-link is-dark', 'is-link is-light']

// The text of `is-dark` and `is-light` took the color of the page (#4716)
it.each(['light', 'dark'])('has readable text in the %s theme', async (theme) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
    mount(
        `<main>
            <template v-for="type in types" :key="type">
                <b-notification :type="type" :closable="false">Text</b-notification>
                <b-tag :type="type">Text</b-tag>
            </template>
        </main>`,
        { types },
    )
    const { violations, passes } = await axe.run(document.body, { runOnly: ['color-contrast'] })
    const low = violations.flatMap(({ nodes }) => nodes.map(({ html }) => html))
    expect(low).toEqual([])
    expect(passes[0].nodes).toHaveLength(types.length * 2)
})
