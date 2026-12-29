// @vitest-environment node

import { fileURLToPath } from 'node:url'

import { normalizePath } from 'vite'
import { describe, expect, it } from 'vitest'

import { createCompiler } from '@/learn/compileSfc'
import { singleFile } from '@/learn/project'
import { findObstacle, playgroundPlugin } from './playgroundPlugin'

const examples = import.meta.glob<string>('../pages/**/examples/*.vue', {
    query: '?raw',
    import: 'default',
    eager: true,
})
const names = Object.keys(examples)
const marked = names.filter((name) => !findObstacle(examples[name]))

describe('the examples with a button for the Playground', () => {
    it('are most of them', () => {
        expect(marked.length / names.length).toBeGreaterThan(0.75)
    })

    it('all compile there', { timeout: 60_000 }, async () => {
        const compile = createCompiler()
        const problems: string[] = []
        for (const name of marked) {
            const result = await compile(singleFile(examples[name]))
            if ('problems' in result) problems.push(`${name}: ${result.problems[0].message}`)
        }
        expect(problems).toEqual([])
    })
})

describe('findObstacle', () => {
    it.each([
        ['another package or file', "import sample from '@/data/sample.json'"],
        ['another package or file', "import {\n    a,\n} from 'lodash'"],
        ['another package or file', "import 'cleave.js'"],
        ['a router', '<b-button tag="router-link" to="/" />'],
        ['Sass', '<style scoped lang="scss">'],
        ['a template in a text', 'template: `<p />`'],
        ['another icon pack', '<b-icon pack="fas" icon="user" />'],
        ['another icon pack', "{ iconPack: 'fa' }"],
        ['a theme of Buefy', "{ value: 'ocean' }"],
        ['another site', '<img src="https://picsum.photos/600" />'],
        ['a file of these docs', '<img src="/src/assets/buefy.png" />'],
    ])('finds %s in %s', (obstacle, code) => {
        expect(findObstacle(code)).toBe(obstacle)
    })

    it.each([
        "import { ref } from 'vue'\nimport { BButton } from 'buefy'",
        '<b-icon pack="mdi" icon="account" />',
        '<b-rate :icon-pack="packs" />',
        "fetch('https://buefy.org/api/v1/throwbacks.json')",
        '<a href="https://google.com">',
        '// See https://github.com/vuejs/vue/issues/9391',
        '<!-- https://github.com/vuejs/rfcs -->',
    ])('finds nothing in %s', (code) => {
        expect(findObstacle(code)).toBeNull()
    })
})

it('marks the component of an example, and no other', () => {
    const { transform } = playgroundPlugin() as unknown as {
        transform: (code: string, id: string) => { code: string } | undefined
    }
    // As Vite does: a path of the system, but with `/` on Windows too
    const folder = normalizePath(
        fileURLToPath(new URL('../pages/components/button/', import.meta.url)),
    )
    const mark = (file: string) => transform('const _sfc_main = {}', folder + file)?.code
    expect(mark('examples/ExSizes.vue')).toContain('_sfc_main.runsInPlayground = true')
    expect(mark('examples/ExRouter.vue')).toBeUndefined()
    expect(mark('examples/ExSizes.vue?raw')).toBeUndefined()
    expect(mark('Button.vue')).toBeUndefined()
})
