import { describe, expect, it } from 'vitest'

import { createCustomVueProject } from './stackBlitz'

describe('createCustomVueProject', () => {
    it('adds the styles of the named themes only to examples that use them', () => {
        const themed = createCustomVueProject("const themes = ['light', 'ocean']", 'Themes').files
        expect(themed['src/styles/_themes.scss']).toContain('bulma-theme("ocean")')
        expect(themed['src/styles/buefy.scss']).toContain('@use "themes";')

        const plain = createCustomVueProject('<template><b-button /></template>', 'Button').files
        expect(plain).not.toHaveProperty(['src/styles/_themes.scss'])
        expect(plain['src/styles/buefy.scss']).not.toContain('themes')
    })
})
