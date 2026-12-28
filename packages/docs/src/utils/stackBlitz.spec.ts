// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { INSTALLED_BUEFY } from './installedBuefy'
import { createCustomNuxtProject, createCustomVueProject } from './stackBlitz'

describe('createCustomVueProject', () => {
    it('adds the styles of the named themes only to examples that use them', () => {
        const themed = createCustomVueProject("const themes = ['light', 'ocean']", 'Themes').files
        expect(themed['src/styles/_themes.scss']).toContain('bulma-theme("ocean")')
        expect(themed['src/styles/buefy.scss']).toContain('@use "themes";')

        const plain = createCustomVueProject('<template><b-button /></template>', 'Button').files
        expect(plain).not.toHaveProperty(['src/styles/_themes.scss'])
        expect(plain['src/styles/buefy.scss']).not.toContain('themes')
    })

    it('installs the Buefy that the docs describe', () => {
        const { files } = createCustomVueProject('<template><b-button /></template>', 'Button')
        expect(JSON.parse(files['package.json']).dependencies.buefy).toBe(INSTALLED_BUEFY)
        const nuxt = createCustomNuxtProject('Nuxt').files
        expect(JSON.parse(nuxt['package.json']).dependencies.buefy).toBe(INSTALLED_BUEFY)
        expect(INSTALLED_BUEFY).toMatch(/^~?\d+\.\d+\.\d+/)
    })
})
