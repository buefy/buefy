import { parse } from 'vue/compiler-sfc'
import type { SFCTemplateBlock } from 'vue/compiler-sfc'

import type { ComponentInfo } from '@/components/ApiView.vue'
import routes, { isComponentPage } from '@/data/routes'
import { API_KINDS, apiRowName } from '@/utils/apiRows'
import type { ApiKind } from '@/utils/apiRows'
import { slugify } from '@/utils/slug'
import { stripHtmlTags } from '@/utils'
import { hasVariablesView } from './types'
import type { IndexedPage, SearchIndex } from './types'

/**
 * Reads what can be found in the pages: the headings from their templates, and the names from the
 * files of the API and variables tables. Runs in Node, in the build and in the tests.
 *
 * @remarks
 * The titles aren't in here, because every page of the site has all of them already.
 */
const templates = import.meta.glob<string>(
    [
        '../components/*.vue',
        '../pages/*.vue',
        '../pages/{components,extensions,installation}/**/*.vue',
        '!../pages/**/examples/**',
    ],
    { query: '?raw', import: 'default', eager: true },
)
const apiFiles = import.meta.glob<{ default: ComponentInfo[] }>(
    '../pages/{components/*,installation}/api/*.ts',
    { eager: true },
)
const variableFiles = import.meta.glob<Record<string, { css?: string; sass?: string }[]>>(
    '../pages/{components/*,installation}/variables/*.ts',
    { eager: true },
)

/** Both kinds of files have the name of the page, such as `table.ts`. */
const byName = <T>(files: Record<string, T>) =>
    new Map(
        Object.entries(files).map(([path, file]) => [path.split('/').pop()!.slice(0, -3), file]),
    )
const apis = byName(apiFiles)
const variables = byName(variableFiles)

type TemplateNode = NonNullable<SFCTemplateBlock['ast']>['children'][number]
type ElementNode = Extract<TemplateNode, { tag: string }>

/** `NodeTypes` of Vue's compiler, which `vue/compiler-sfc` doesn't have. */
const TEXT = 2
const INTERPOLATION = 5

const isElement = (node: TemplateNode): node is ElementNode => 'tag' in node
function attribute({ props }: ElementNode, name: string) {
    const found = props.find((prop) => prop.name === name && 'value' in prop)
    return found && 'value' in found ? found.value?.content : undefined
}

/** Returns `null` for a text that is only known when the page runs. */
function textOf(node: ElementNode): string | null {
    let text = ''
    for (const child of node.children) {
        if (child.type === TEXT) text += child.content
        else if (child.type === INTERPOLATION) return null
        else if (isElement(child)) {
            const inner = textOf(child)
            if (inner === null) return null
            text += inner
        }
    }
    return text.replace(/\s+/g, ' ').trim()
}

/** Collects the headings of a template and of the site's own components in it. */
function readHeadings(file: string, page: IndexedPage) {
    const visit = (nodes: TemplateNode[]) => {
        for (const node of nodes) {
            if (!isElement(node)) continue
            // Not always on the page, such as the list of supporters
            if (node.props.some(({ name }) => /^(if|else|else-if)$/.test(name))) continue
            const id = attribute(node, 'id')
            if (node.tag === 'Example') {
                const title = attribute(node, 'title')
                if (title) page.headings.push(title)
            } else if (node.tag === 'SectionTitle' || /^h[23]$/.test(node.tag)) {
                const text = textOf(node)
                if (!text) continue
                if (!id) page.words.push(text)
                else page.headings.push(slugify(text) === id ? text : [text, id])
                continue
            } else if (`../components/${node.tag}.vue` in templates) {
                readHeadings(`../components/${node.tag}.vue`, page)
            }
            visit(node.children)
        }
    }
    visit(parse(templates[file]).descriptor.template?.ast?.children ?? [])
}

function readApi(name: string): IndexedPage['api'] {
    return apis.get(name)?.default.map((section) => {
        const names = (kind: ApiKind) =>
            (section[kind] ?? [])
                .map((row) => apiRowName(row.name))
                // Not "Any native attribute"
                .filter((text) => !text.includes(' '))
                .join(' ')
        return [section.title ?? '', ...(Object.keys(API_KINDS) as ApiKind[]).map(names)]
    })
}

function readVariables(name: string) {
    const rows = Object.values(variables.get(name) ?? {}).flat()
    const names = rows.flatMap(({ css, sass }) => [css, sass]).filter((text) => text !== undefined)
    // Some cells have several names, or say "None"
    const found = names.flatMap((text) => stripHtmlTags(text).match(/(--|\$)[\w-]+/g) ?? [])
    return [...new Set(found)].join(' ')
}

const index: SearchIndex = {}
for (const [key, { githubPath }] of Object.entries(routes)) {
    const file = `../${githubPath}`
    if (!(file in templates)) continue
    const page: IndexedPage = { headings: [], words: [] }
    readHeadings(file, page)
    const name = key.split('/').pop()!
    const api = readApi(name)
    if (api) page.api = api
    const variableNames = readVariables(name)
    // Some components have the file but don't show it. Guides have tables of their own.
    if (variableNames && (hasVariablesView(page) || !isComponentPage(routes[key]))) {
        page.variables = variableNames
    }
    if (page.headings.length || page.words.length) index[key] = page
}

export default index
