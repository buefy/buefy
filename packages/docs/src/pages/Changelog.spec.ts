import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'

import Changelog from './Changelog.vue'

it('leads to the releases and says nothing that a release can make wrong', () => {
    const page = mount(Changelog, {
        global: {
            stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
        },
    })
    expect(page.findAll('a').map((link) => link.attributes('href'))).toEqual(
        expect.arrayContaining([
            'https://github.com/buefy/buefy/releases',
            'https://www.npmjs.com/package/buefy?activeTab=versions',
            '/documentation/deprecations',
            '/documentation/migration',
        ]),
    )
    expect(page.text()).not.toMatch(/in progress|maintenance|still accepted/i)
    // No number of a release, except the one of Buefy for Vue 2
    expect(page.text().replaceAll('0.9', '')).not.toMatch(/\d\.(\d|x)/)
})
