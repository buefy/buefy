import axe from 'axe-core'
import { expect, it, onTestFinished } from 'vitest'
import { userEvent } from 'vitest/browser'
import { nextTick } from 'vue'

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

// The text and the border had the color of the page
it.each(['light', 'dark'])('shows an outlined button without a type in the %s theme', (theme) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
    mount(`<main>
        <b-button>Text</b-button>
        <b-button outlined>Text</b-button>
        <b-button type="is-primary" outlined>Text</b-button>
    </main>`)
    const [plain, outlined, primary] = Array.from(
        document.querySelectorAll('main button'),
        (button) => getComputedStyle(button),
    )
    expect(outlined.color).toBe(plain.color)
    expect(outlined.borderColor).toBe(plain.color)
    // a type keeps its own color
    expect(primary.color).toBe('rgb(0, 209, 178)')
})

// The colors for the focus were empty, so the text of `is-toggle` was light on the page
it.each(['', 'is-boxed', 'is-toggle'])('keeps the look of a "%s" tab in focus', async (type) => {
    mount(
        `<b-tabs :type="type">
            <b-tab-item label="One">1</b-tab-item>
            <b-tab-item label="Two">2</b-tab-item>
        </b-tabs>`,
        { type },
    )
    await nextTick()
    const tab = document.querySelector<HTMLElement>('.tabs li.is-active a')!
    const look = () => {
        const { color, backgroundColor, borderColor } = getComputedStyle(tab)
        return { color, backgroundColor, borderColor }
    }
    const before = look()
    tab.focus()
    expect(document.activeElement).toBe(tab)
    expect(look()).toEqual(before)
})

it('outlines a tab that has the focus from the keyboard', async () => {
    mount(`<main>
        <button>Before</button>
        <b-tabs type="is-toggle"><b-tab-item label="One">1</b-tab-item></b-tabs>
    </main>`)
    await nextTick()
    const tab = document.querySelector<HTMLElement>('.tabs a')!
    await userEvent.click(tab)
    expect(document.activeElement).toBe(tab)
    expect(getComputedStyle(tab).outlineStyle).toBe('none')
    document.querySelector<HTMLElement>('main > button')!.focus()
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(tab)
    expect(getComputedStyle(tab).outlineStyle).toBe('solid')
})

// It was white in both
it.each([
    ['light', 'rgba(255, 255, 255, 0.5)'],
    ['dark', 'rgba(20, 22, 26, 0.5)'],
])('covers the page with the background of the %s theme while loading', (theme, color) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
    mount(`<b-loading :model-value="true" />`)
    const { backgroundColor } = getComputedStyle(document.querySelector('.loading-background')!)
    expect(backgroundColor).toBe(color)
})
