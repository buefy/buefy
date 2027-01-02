import { createApp } from 'vue'
import { expect, it, onTestFinished } from 'vitest'

import Buefy, { buefyIcons, type BuefyConfigOptions } from '../src'
import '../src/scss/versions/buefy-bulma-bundle.scss'
import { part } from '../test-adapters/parts'

// in a file of its own, because the other tests of the icons turn all animations off
const show = (template: string, options?: BuefyConfigOptions) => {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp({
        data: () => ({ nodes: [{ id: 1, label: 'A', isLeaf: false }] }),
        // never answers, so the node keeps loading
        methods: { load: () => new Promise(() => {}) },
        template,
    })
    app.use(Buefy, options).mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
    })
    return host
}

it('spins the loading icon of an adapter, and no other', () => {
    const host = show(`<b-icon icon="loading" both /><b-icon icon="check" both />`, {
        icons: buefyIcons,
    })
    const [loading, check] = host.querySelectorAll(`${part('icon')} > svg`)
    expect(getComputedStyle(loading).animationName).toBe('spinAround')
    expect(getComputedStyle(check).animationName).toBe('none')
    // the box stays, so that a component can still place it
    expect(getComputedStyle(loading.parentElement!).animationName).toBe('none')
})

// Tree turned the box of its loading icon before there were adapters. Both turning would add up.
it.each([
    ['the icon font', undefined, 1],
    ['an adapter', { icons: buefyIcons }, 1],
])('spins the loading icon of a Tree once with %s', async (_name, options, turning) => {
    const host = show(`<b-tree :data="nodes" lazy :load="load" />`, options)
    host.querySelector<HTMLElement>('.b-tree-node-toggle')!.click()
    await expect.poll(() => host.querySelector('.b-tree-loading-icon')).not.toBeNull()
    const box = host.querySelector('.b-tree-loading-icon')!
    const names = [box, box.firstElementChild!].map((each) => getComputedStyle(each).animationName)
    expect(names.filter((name) => name === 'spinAround')).toHaveLength(turning)
})
