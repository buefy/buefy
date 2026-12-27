// @vitest-environment node
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { sassParts } from './sassParts'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const bulmaDir = path('../../../../../../node_modules/bulma/sass')
const buefyDir = path('../../../../../buefy/src/scss/components')
const plain = (name: string) => name.toLowerCase().replace(' ', '')

describe('sassParts', () => {
    // the page lists the files of icons as always needed
    const withoutIcon = (names: string[]) => names.filter((name) => name !== 'icon').sort()

    it('has every component of the docs', () => {
        const pages = readdirSync(path('../../components'), { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map(({ name }) => name)
        expect(sassParts.map(({ component }) => plain(component)).sort()).toEqual(
            withoutIcon(pages),
        )
    })

    it('has every Sass file of a component', () => {
        const files = readdirSync(buefyDir).map((file) => file.replace(/^_|\.scss$/g, ''))
        const listed = new Set(sassParts.flatMap(({ buefy = [] }) => buefy))
        expect([...listed].sort()).toEqual(withoutIcon(files))
    })

    it('names files and components that exist', () => {
        const components = sassParts.map(({ component }) => component)
        for (const { bulma = [], needs = [] } of sassParts) {
            for (const file of bulma) {
                expect(existsSync(`${bulmaDir}/${file}.scss`), file).toBe(true)
            }
            expect(components).toEqual(expect.arrayContaining(needs))
        }
    })
})
