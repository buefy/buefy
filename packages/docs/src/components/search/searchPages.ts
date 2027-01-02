import routes, { isComponentPage } from '@/data/routes'
import searchWords from '@/data/searchWords'
import { createMatcher } from '@/search/match'
import type { Entry } from '@/search/match'
import { hasVariablesView } from '@/search/types'
import type { SearchIndex } from '@/search/types'
import { stripHtmlTags } from '@/utils'
import { API_KINDS, apiRowId } from '@/utils/apiRows'
import type { ApiKind } from '@/utils/apiRows'
import { slugify } from '@/utils/slug'
import type { Search, SearchResult } from './results'

/** Nobody reads more, and drawing hundreds of them makes typing slow. */
const MAX_RESULTS = 30

/** Nobody looks for these. A page with `noindex`, such as the certificate of Learn, is left out too. */
const LEFT_OUT = new Set(['/', 'notfound'])

const upperFirst = (text: string) => text[0].toUpperCase() + text.slice(1)
/** "Table", or "Table Column" for a part of it. */
const nameOf = (title: string, part = '') =>
    !part || slugify(part).replaceAll('-', '') === slugify(title).replaceAll('-', '')
        ? title
        : part.startsWith(title)
          ? part
          : `${title} ${part}`

function kindOfPage(name: string) {
    if (name.startsWith('learn/')) return 'Lesson'
    if (name.startsWith('extensions/')) return 'Extension'
    if (isComponentPage(routes[name])) return 'Component'
    return name.startsWith('documentation/') ? 'Guide' : 'Page'
}

/** Everything of a page that can be found. */
export function* entriesOf(name: string, index: SearchIndex): Generator<Entry<SearchResult>> {
    const { title, subtitle, path } = routes[name]
    const description = stripHtmlTags(subtitle)
    const page = { title, subtitle: `${kindOfPage(name)}: ${description}`, path }
    const add = (item: SearchResult, text: string, weight: number, context = title) => ({
        item,
        text,
        weight,
        context,
        page: name,
    })
    yield add(page, title, 10)
    yield add(page, description, 3)
    for (const word of searchWords[name] ?? []) yield add(page, word, 8)

    const known = index[name]
    if (!known) return
    const { headings, words, api = [], variables = '' } = known
    for (const text of words) yield add(page, text, 4)
    for (const heading of headings) {
        const [text, id] = typeof heading === 'string' ? [heading, slugify(heading)] : heading
        yield add({ title: text, subtitle: `Section of ${title}`, path: `${path}#${id}` }, text, 7)
    }
    for (const [part, ...lists] of api) {
        for (const [position, kind] of (Object.keys(API_KINDS) as ApiKind[]).entries()) {
            for (const text of lists[position].split(' ').filter(Boolean)) {
                const id = apiRowId(path.split('/').pop()!, part, kind, text)
                const word = isComponentPage(routes[name]) ? API_KINDS[kind] : 'option'
                const subtitle = `${upperFirst(word)} of ${nameOf(title, part)}`
                const item = { title: text, subtitle, path: `${path}#${id}` }
                yield { ...add(item, text, 5, `${title} ${part} ${word}`), isCode: true }
            }
        }
    }
    const place = hasVariablesView(known) ? `${path}#variables-view` : path
    for (const text of variables.split(' ').filter(Boolean)) {
        const item = { title: text, subtitle: `Variable of ${title}`, path: place }
        yield { ...add(item, text, 2), isCode: true }
    }
}

/**
 * Prepares the search in the pages and in what the index knows of them.
 *
 * @param index - Without one, only the titles and descriptions of the pages can be found.
 */
export function createSearch(index: SearchIndex = {}): Search {
    const names = Object.keys(routes).filter((name) => !LEFT_OUT.has(name) && !routes[name].noindex)
    const match = createMatcher(names.flatMap((name) => [...entriesOf(name, index)]))
    return (term) => {
        const seen = new Set<string>()
        const results: SearchResult[] = []
        for (const result of match(term)) {
            // A page has several entries, and all variables of a page lead to the same place
            const key = `${result.path} ${result.title}`
            if (seen.has(key)) continue
            seen.add(key)
            results.push(result)
            if (results.length === MAX_RESULTS) break
        }
        return results
    }
}
