// @vitest-environment node
import { describe, expect, it } from 'vitest'

import componentGroups from './componentGroups'
import menu from './menu'

describe('componentGroups', () => {
    it('has the page of every component once', () => {
        const pages = import.meta.glob('../pages/components/*/*.vue')
        const files = componentGroups.flatMap(({ components }) =>
            components.map(({ githubPath }) => `../${githubPath}`),
        )
        expect(files.sort()).toEqual(Object.keys(pages).sort())
    })

    it('uses the groups of the sidebar that have components', () => {
        const sidebar = menu.documentation.map(({ category }) => category)
        const labels = componentGroups.map(({ label }) => label)

        expect(labels).toEqual(sidebar.filter((category) => labels.includes(category)))
        expect(labels).toContain('Actions')
        expect(labels).not.toContain('Getting Started')
    })
})
