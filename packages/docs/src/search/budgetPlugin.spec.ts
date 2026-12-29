import { randomBytes } from 'node:crypto'
import { expect, it, vi } from 'vitest'

import type { Chunk } from '../learn/budgetPlugin'
import { filesOfSearch, searchBudgetPlugin } from './budgetPlugin'

const chunk = (moduleIds: string[], imports: string[] = [], isEntry = false): Chunk => ({
    facadeModuleId: null,
    moduleIds,
    imports,
    dynamicImports: [],
    isEntry,
    isDynamicEntry: !isEntry,
})
const chunks = {
    'index.js': chunk(['/docs/src/main.ts'], ['shared.js'], true),
    'shared.js': chunk(['/docs/src/utils/index.ts']),
    'dialog.js': chunk(['/docs/src/components/search/SearchDialog.vue'], ['shared.js', 'own.js']),
    'own.js': chunk(['/docs/src/search/match.ts']),
    'words.js': chunk(['\0virtual:search-index']),
    'table.js': chunk(['/docs/src/pages/Table.vue']),
}

it('counts what only the search loads', () => {
    expect(filesOfSearch(chunks)).toEqual({
        everyPage: ['index.js', 'shared.js'],
        search: ['dialog.js', 'own.js', 'words.js'],
        early: [],
    })
})

it('finds a part of the search that loads with every page', () => {
    const index = chunk(['/docs/src/main.ts'], ['words.js'], true)
    expect(filesOfSearch({ ...chunks, 'index.js': index }).early).toEqual([
        '\0virtual:search-index',
    ])
})

it('fails when the search is too large, and only warns when Buefy made every page larger', () => {
    // Text that gzip can't make smaller
    const large = randomBytes(400_000).toString('base64')
    const check = (name: string) => {
        const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
        const files = Object.entries(chunks).map(([key, file]) => [
            key,
            { ...file, type: 'chunk', code: key === name ? large : '' },
        ])
        const { handler } = searchBudgetPlugin().generateBundle as unknown as {
            handler: (options: null, bundle: object) => void
        }
        handler.call(log, null, Object.fromEntries(files))
        return [log.error.mock.calls.length, log.warn.mock.calls.length]
    }
    expect(check('dialog.js')).toEqual([1, 0])
    expect(check('shared.js')).toEqual([0, 1])
})
