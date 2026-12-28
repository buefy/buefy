import menu from '@/data/menu'
import type { PageTree } from '@/data/menu'
import routes from '@/data/routes'
import { stripHtmlTags } from '@/utils'
import { wordsOf } from './results'
import type { SearchGroup, SearchResult } from './results'

interface Page extends SearchResult {
    group: string
}

const groups = new Map<string, string>()

function readMenu(items: PageTree[], prefix = '') {
    for (const { category, pages } of items) {
        for (const page of pages) {
            if (typeof page === 'string') groups.set(page, prefix + category)
            else readMenu([page], prefix)
        }
    }
}
readMenu(menu.documentation)
// "Validation" alone would look like a part of Buefy
readMenu(menu.extensions, 'Extensions: ')

function groupOf(name: string) {
    if (name === 'playground' || name.startsWith('learn')) return 'Learn'
    if (name.startsWith('extensions')) return groups.get(name) ?? 'Extensions'
    return groups.get(name) ?? 'Documentation'
}

const pages: Page[] = Object.entries(routes)
    // The certificate only makes sense at the end of Learn
    .filter(([, { menu, noindex }]) => menu && menu !== 'expo' && !noindex)
    .map(([name, { title, subtitle, path }]) => ({
        title,
        subtitle: stripHtmlTags(subtitle),
        path,
        group: groupOf(name),
    }))

/** How well a page fits, or 0 if a word is missing. */
function scoreOf({ title, subtitle }: SearchResult, words: string[]) {
    const name = title.toLowerCase()
    const text = `${name}\n${subtitle.toLowerCase()}`
    if (!words.every((word) => text.includes(word))) return 0

    const term = words.join(' ')
    if (name === term) return 5
    if (name.startsWith(term)) return 4
    if (name.includes(` ${term}`)) return 3
    return words.every((word) => name.includes(word)) ? 2 : 1
}

/** Finds pages whose title and subtitle have all words of the term. */
export function searchPages(term: string): SearchGroup[] {
    const words = wordsOf(term)
    if (!words.length) return []

    const found = pages
        .map((page) => ({ page, score: scoreOf(page, words) }))
        .filter(({ score }) => score > 0)
        // The sort is stable, so that equal pages stay in the order of the docs
        .sort((a, b) => b.score - a.score)

    // A group is where its best page is
    const byName = new Map<string, SearchResult[]>()
    for (const { page } of found) {
        const { group, ...result } = page
        byName.set(group, [...(byName.get(group) ?? []), result])
    }
    return [...byName].map(([name, results]) => ({ name, results }))
}
