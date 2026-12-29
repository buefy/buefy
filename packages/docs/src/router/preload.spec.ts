import { readFileSync } from 'node:fs'
import type { OutputBundle } from 'rollup'
import { describe, expect, it } from 'vitest'

import routes from '@/data/routes'
import { filesOf, preloadTags, readPageModules } from './preload'

const source = readFileSync('src/router/index.ts', 'utf8')

describe('files of a page', () => {
    it('finds those of every page', () => {
        const keys = Object.keys(routes).filter((key) => key !== 'notfound')
        const modules = readPageModules(source, keys)
        const template = 'templates/Documentation.vue'
        expect(modules['/']).toEqual(['pages/Home.vue'])
        expect(modules['documentation/table']).toEqual([
            template,
            'pages/components/table/Table.vue',
        ])
        expect(modules.expo).toEqual([template, 'pages/Expo.vue'])
        expect(modules.learn).toEqual(['templates/Learn.vue', 'pages/learn/LearnHome.vue'])
        expect(modules['learn/first-steps/props']).toEqual([
            'templates/Learn.vue',
            'pages/learn/LessonPage.vue',
        ])
        expect(() => readPageModules(source, ['other'])).toThrow('"other"')
    })

    it('lists what the page loads, without what every page has', () => {
        const chunk = (fileName: string, id: string, imports: string[], css: string[] = []) => ({
            type: 'chunk',
            fileName,
            moduleIds: [id],
            imports,
            isEntry: fileName === 'index.js',
            viteMetadata: { importedCss: new Set(css) },
        })
        const bundle = Object.fromEntries(
            [
                chunk('index.js', '/src/main.ts', ['vue.js'], ['index.css']),
                chunk('vue.js', '/vue.js', []),
                chunk('Table.js', '/src/pages/Table.vue?vue&type=script', ['vue.js', 'shared.js']),
                chunk('shared.js', '/src/shared.ts', ['index.js'], ['shared.css']),
                chunk('Other.js', '/src/pages/Other.vue', []),
            ].map((file) => [file.fileName, file]),
        ) as unknown as OutputBundle
        const files = filesOf(['pages/Table.vue'], bundle)
        expect(files).toEqual(['Table.js', 'shared.js', 'shared.css'])
        expect(() => filesOf(['pages/Gone.vue'], bundle)).toThrow('No script has')

        const tags = preloadTags(files, '/next/')
        expect(tags).toContain('<link rel="modulepreload" crossorigin href="/next/Table.js">')
        expect(tags).toContain(
            '<link rel="preload" as="style" crossorigin href="/next/shared.css">',
        )
    })
})
