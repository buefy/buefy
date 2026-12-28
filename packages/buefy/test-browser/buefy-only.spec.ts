import { createApp } from 'vue'
import { beforeAll, expect, it, onTestFinished } from 'vitest'
import { commands } from 'vitest/browser'

import './no-animations.css'
import { createTestApp } from './app'
import { templates } from './templates'

// This page must not load the stylesheet with all of Bulma, as `mount.ts` does

let standalone: string
let only: string
let bulma: string
let bulmaOfApp: string

beforeAll(async () => {
    ;({ standalone, only } = await commands.compileBuefy())
    bulma = await commands.compileBulma()
    bulmaOfApp = await commands.compileBulma(
        '@use "bulma/sass/components/navbar" with ($navbar-height: 5rem);',
    )
}, 120_000)

/** Puts stylesheets on the page, in this order. */
const load = (...sheets: string[]) => {
    const elements = sheets.map((css) => {
        const element = document.createElement('style')
        element.textContent = css
        document.head.append(element)
        return element
    })
    const unload = () => elements.forEach((element) => element.remove())
    onTestFinished(unload)
    return unload
}

const show = (template: string) => {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createTestApp(template, createApp)
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
    })
}

/** What the browser makes of the styles, for every element on the page. */
const look = () =>
    Array.from(document.body.querySelectorAll('*')).flatMap((element) =>
        ['', '::before', '::after'].flatMap((pseudo) => {
            const style = getComputedStyle(element, pseudo)
            // it is not on the page, and most elements have none
            if (pseudo && style.content === 'none') return []
            // Firefox lists variables as well, but leaves out some of them, and not always the same
            const names = Array.from(style).filter((name) => !name.startsWith('--'))
            const values = names.map((name) => `${name}: ${style.getPropertyValue(name)}`)
            // one text, because comparing long lists is slow
            return `${element.tagName}.${element.getAttribute('class')}${pseudo}\n${values.join('\n')}`
        }),
    )

it('keeps the height that an app sets for the navbar of Bulma', () => {
    show(templates.BNavbar)
    const height = () => document.querySelector('.navbar')!.getBoundingClientRect().height

    const unload = load(bulmaOfApp, standalone)
    expect(height()).toBe(52)
    unload()
    load(bulmaOfApp, only)
    expect(height()).toBe(80)
})

const cases: Record<string, string> = {
    ...templates,
    'a dropdown with a link': `<b-dropdown inline>
        <b-dropdown-item has-link><a href="/">A</a></b-dropdown-item>
        <b-dropdown-item has-link><a href="/" class="is-active">B</a></b-dropdown-item>
    </b-dropdown>`,
    'progress without a value': `<b-progress /><b-progress type="is-info" size="is-large" />`,
    'progress of several bars': `<b-progress format="percent" size="is-small">
        <template #bar><b-progress-bar aria-label="Done" type="is-info" :value="40" show-value /></template>
    </b-progress>`,
    'taginputs of all kinds': `<b-taginput :model-value="['a']" size="is-large" type="is-danger" />
        <b-taginput :model-value="['a']" ellipsis closable rounded disabled />`,
    'skeletons of Buefy and Bulma': `<b-skeleton size="is-large" rounded />
        <div class="skeleton-block">A</div><button class="button is-skeleton">B</button>`,
}

it.each(Object.keys(cases))('shows %s as with the standalone stylesheet', (name) => {
    show(cases[name])

    const unload = load(bulma, standalone)
    const expected = look()
    expect(expected.length).toBeGreaterThan(0)
    unload()
    load(bulma, only)
    expect(look()).toEqual(expected)
})
