import { expect, it } from 'vitest'

import type { Chunk } from '../learn/budgetPlugin'
import { filesOfSearch } from './budgetPlugin'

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
