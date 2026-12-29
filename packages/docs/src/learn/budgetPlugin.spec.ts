import { describe, expect, it } from 'vitest'

import { filesOfPage, findCompiler, findLeaks } from './budgetPlugin'
import type { Chunk } from './budgetPlugin'

const chunk = (facadeModuleId: string | null, moduleIds: string[], imports: string[] = []) => ({
    facadeModuleId,
    moduleIds,
    imports,
    dynamicImports: [],
    isEntry: facadeModuleId === '/docs/index.html',
    isDynamicEntry: !!facadeModuleId,
})
const chunks: Record<string, Chunk> = {
    'index.js': chunk('/docs/index.html', ['/docs/src/main.ts', '/docs/src/learn/codeHash.ts']),
    'Playground.js': {
        ...chunk(null, ['/docs/src/pages/Playground.vue'], ['index.js', 'shared.js']),
        isDynamicEntry: true,
    },
    'CodeEditor.js': chunk('/docs/src/learn/CodeEditor.vue', ['/x/node_modules/codemirror/a.js']),
    'shared.js': chunk(null, ['/docs/src/learn/ViewTabs.vue']),
    'Table.js': chunk('/docs/src/pages/Table.vue', [], ['index.js']),
}

describe('budgetPlugin', () => {
    it('allows pages that load nothing of Learn', () => {
        expect(findLeaks(chunks)).toEqual([])
    })

    it('finds a page that loads a part of it, also through another file', () => {
        const table = chunk('/docs/src/pages/Table.vue', [], ['shared.js'])
        expect(findLeaks({ ...chunks, 'Table.js': table })).toEqual([
            '/docs/src/pages/Table.vue: /docs/src/learn/ViewTabs.vue',
        ])
        const index = chunk('/docs/index.html', ['/x/node_modules/@vue/repl/dist/core.js'])
        expect(findLeaks({ ...chunks, 'index.js': index })).not.toEqual([])
    })

    it('lets the button of an example load the way into the Playground, and no page', () => {
        const handOver = '/docs/src/learn/handOver.ts'
        const button = { ...chunk(null, [handOver, '/docs/src/learn/project.ts']) }
        const part = { ...button, isDynamicEntry: true }
        expect(findLeaks({ ...chunks, 'handOver.js': part })).toEqual([])
        const table = chunk('/docs/src/pages/Table.vue', [], ['handOver.js'])
        expect(findLeaks({ ...chunks, 'handOver.js': part, 'Table.js': table })).toHaveLength(2)
        const merged = chunk('/docs/src/pages/Table.vue', ['/docs/src/pages/Table.vue', handOver])
        expect(findLeaks({ ...chunks, 'Table.js': merged })).toHaveLength(1)
    })

    it('finds the compiler in a page, where it must not run', () => {
        expect(findCompiler(chunks)).toEqual([])
        const id = '/docs/src/learn/compileSfc.ts'
        expect(findCompiler({ ...chunks, 'a.js': chunk(id, [id]) })).toEqual([id])
        const vue = '/x/node_modules/@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js'
        expect(findCompiler({ ...chunks, 'b.js': chunk(null, [vue]) })).toEqual([vue])
    })

    it('counts what only a page of Learn loads', () => {
        const page = 'pages/Playground.vue'
        expect(filesOfPage(chunks, page, false).sort()).toEqual(['Playground.js', 'shared.js'])
        expect(filesOfPage(chunks, page, true).sort()).toEqual([
            'CodeEditor.js',
            'Playground.js',
            'shared.js',
        ])
    })

    it('counts the file of a page that is only there as one of its blocks', () => {
        const id = '/docs/src/pages/learn/LessonPage.vue?vue&type=script&setup=true&lang.ts'
        const lesson = { ...chunk(null, [id], ['shared.js']), isDynamicEntry: true }
        expect(
            filesOfPage({ ...chunks, 'Lesson.js': lesson }, 'pages/learn/LessonPage.vue', false),
        ).toEqual(['Lesson.js', 'shared.js'])
    })
})
