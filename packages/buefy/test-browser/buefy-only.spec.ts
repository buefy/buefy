import { beforeAll, expect, it } from 'vitest'
import { commands } from 'vitest/browser'

import './no-animations.css'
import { load, look, show } from './looks'
import { templates } from './templates'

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
