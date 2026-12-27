// Generates the LLM-oriented references used by buefy-mcp and other AI tools:
//
// - mcp.txt: Markdown reference of every Buefy component, built from the docs API files
//   (packages/docs/src/pages/components/<name>/api/<name>.ts)
// - mcp-examples.json: the verbatim source of every example shown on the docs pages,
//   in page order, with the title the page gives it
//
//   node build/generate-mcp.mjs          write the files that changed
//   node build/generate-mcp.mjs --check  exit 1 if either file is out of date
//
// The output is deterministic (sorted inputs, no timestamps, LF line endings) so the
// committed files can be checked in CI and consumers can checksum them.
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as vm from 'node:vm'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgBuefyDir = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgBuefyDir, '../..')
const docsDir = path.resolve(repoRoot, 'packages/docs')
const componentsDir = path.join(docsDir, 'src/pages/components')
const libComponentsDir = path.join(pkgBuefyDir, 'src/components')
const outputPath = path.join(repoRoot, 'mcp.txt')
const examplesPath = path.join(repoRoot, 'mcp-examples.json')

const checkOnly = process.argv.includes('--check')

// API section titles that do not map onto `B<Parent><Title>` or `B<Title>`.
const SECTION_NAME_OVERRIDES = {
    steps: { Item: 'BStepItem' },
    tabs: { Item: 'BTabItem' },
}

// Presentational tags used in the API descriptions. Anything else in angle brackets
// (e.g. `Array<String>`, `VNode<...>`) is part of a type expression and is kept.
const PRESENTATIONAL_TAGS = /<\/?(?:a|b|br|code|div|em|i|p|small|span|strong)\b[^>]*>/gi

function fail(message) {
    console.error(`generate-mcp: ${message}`)
    process.exit(1)
}

function decodeEntities(str) {
    return str
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
}

/**
 * Markdown code span for `code`. Per CommonMark, the fence must be longer than the
 * longest run of backticks inside it, padded with spaces when the content contains
 * backticks (e.g. a template-literal default). An empty `<code></code>` denotes the
 * empty-string value, so it is rendered as `""` rather than a stray double backtick.
 */
function toCodeSpan(code) {
    if (code === '') return '`""`'
    const longestRun = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length))
    const fence = '`'.repeat(longestRun + 1)
    const pad = longestRun > 0 ? ' ' : ''
    return fence + pad + code + pad + fence
}

/**
 * Converts an API description fragment (a small subset of HTML) to a single-line
 * Markdown table cell: `<code>` becomes a code span, links keep their URL, bold stays
 * bold, other presentational tags are removed and `|` is escaped.
 */
function toCell(value) {
    if (typeof value !== 'string') return '—'
    let str = value
        .replace(/<code>([\s\S]*?)<\/code>/gi, (_, code) => toCodeSpan(code.trim()))
        .replace(
            /<a\s[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
            (_, href, text) => `[${text.trim()}](${href})`,
        )
        .replace(/<(b|strong)>([\s\S]*?)<\/\1>/gi, (_, _tag, text) => `**${text.trim()}**`)
    // repeat until stable so that fragments like `<di<b>v>` cannot reassemble into a tag
    let previous
    do {
        previous = str
        str = str.replace(PRESENTATIONAL_TAGS, ' ')
    } while (str !== previous)
    str = decodeEntities(str).replace(/\s+/g, ' ').trim()
    if (!str) return '—'
    // Escape backslashes first so a cell ending in `\` cannot turn the next `|` literal.
    str = str.replace(/\\/g, '\\\\').replace(/\|/g, '\\|')
    // Outside code spans, escape `<`/`>` so plain types like Array<String> are not
    // read as HTML tags (code spans already show them literally).
    return str.replace(/(`+)[\s\S]*?\1|[<>]/g, (m) => (m === '<' || m === '>' ? `\\${m}` : m))
}

/** Name cells are identifiers: drop the code-span backticks. */
function toNameCell(value) {
    return toCell(value).replace(/`/g, '')
}

/** The rows that API files import, as globals for the scripts that read those files. */
const sharedRows = {
    ...(await import(pathToFileURL(path.join(repoRoot, 'packages/docs/src/data/formApi.ts')).href)),
}

/**
 * Reads an API file as a plain script. CI runs this without installed packages, so no bundler can
 * resolve the import of the shared rows.
 */
function parseApiFile(filePath) {
    const src = fs
        .readFileSync(filePath, 'utf-8')
        .replace(/^import \{[^}]*\} from '[./]+\/data\/formApi'$/m, '')
        .trim()
        .replace(/^export default\s+/, '')
    let data
    try {
        data = vm.runInNewContext(src, { ...sharedRows })
    } catch (e) {
        fail(`could not parse ${path.relative(repoRoot, filePath)}: ${e.message}`)
    }
    if (!Array.isArray(data) || data.length === 0) {
        fail(`${path.relative(repoRoot, filePath)} does not export a non-empty array`)
    }
    return data
}

/** Component names exported by the library, e.g. `export { Tabs as BTabs, TabItem as BTabItem }`. */
function readExportedComponentNames() {
    const names = new Set()
    for (const dir of fs.readdirSync(libComponentsDir)) {
        const indexFile = path.join(libComponentsDir, dir, 'index.ts')
        if (!fs.existsSync(indexFile)) continue
        const content = fs.readFileSync(indexFile, 'utf-8')
        for (const match of content.matchAll(/\bas\s+(B[A-Za-z]+)\b/g)) names.add(match[1])
    }
    return names
}

function resolveComponentName(dir, parentName, section, exported) {
    const title = section.title || ''
    const override = SECTION_NAME_OVERRIDES[dir]?.[title]
    const compact = title.replace(/\s+/g, '')
    const candidates = override
        ? [override]
        : compact
          ? [parentName + compact, 'B' + compact]
          : [parentName]
    const name = candidates.find((candidate) => exported.has(candidate))
    if (!name) {
        fail(
            `cannot map API section "${title}" of ${dir} to an exported component ` +
                `(tried ${candidates.join(', ')}); add it to SECTION_NAME_OVERRIDES`,
        )
    }
    return name
}

const TABLES = [
    {
        key: 'props',
        heading: 'Props',
        columns: ['Prop', 'Type', 'Values', 'Default', 'Description'],
        row: (p) => [
            toNameCell(p.name),
            toCell(p.type),
            toCell(p.values),
            toCell(p.default),
            (p.required ? '**Required.** ' : '') + toCell(p.description),
        ],
    },
    {
        key: 'events',
        heading: 'Events',
        columns: ['Event', 'Parameters', 'Description'],
        row: (e) => [toNameCell(e.name), toCell(e.parameters), toCell(e.description)],
    },
    {
        key: 'slots',
        heading: 'Slots',
        columns: ['Slot', 'Props', 'Description'],
        row: (s) => [toNameCell(s.name), toCell(s.props), toCell(s.description)],
    },
    {
        key: 'methods',
        heading: 'Methods',
        columns: ['Method', 'Parameters', 'Return', 'Description'],
        row: (m) => [
            toNameCell(m.name),
            toCell(m.parameters),
            toCell(m.return),
            toCell(m.description),
        ],
    },
]

function renderSection(section, componentName, lines) {
    for (const table of TABLES) {
        const entries = section[table.key]
        if (!entries || entries.length === 0) continue
        lines.push(`#### ${table.heading}`)
        lines.push(`| ${table.columns.join(' | ')} |`)
        lines.push(`|${table.columns.map(() => '---|').join('')}`)
        const seen = new Set()
        for (const entry of entries) {
            const line = `| ${table.row(entry).join(' | ')} |`
            if (seen.has(line)) {
                console.warn(
                    `generate-mcp: skipping duplicate ${table.key} row in ${componentName}: ${line}`,
                )
                continue
            }
            seen.add(line)
            lines.push(line)
        }
        lines.push('')
    }
}

/**
 * Reads the examples of a docs page in the order it shows them. Each
 * `<Example :code="ExFooCode" title="...">` is matched to its
 * `import ExFooCode from './examples/ExFoo.vue?raw'`. An example without a `:code`
 * binding takes its source from a `<CodeView :code="preformat(foo)">` in its body.
 * A `<CodeView>` outside any example counts too when its code is a `?raw` import.
 */
function collectExamples(pageFile, componentName) {
    const page = fs.readFileSync(pageFile, 'utf-8').replace(/\r\n/g, '\n')
    const pageDir = path.dirname(pageFile)
    const rawImports = new Map()
    for (const match of page.matchAll(/^\s*import\s+(\w+)\s+from\s+['"]([^'"]+)\?raw['"]/gm)) {
        rawImports.set(match[1], match[2])
    }

    // [position in the page, attributes, code binding] of every example to collect
    const sources = []
    const exampleRanges = []
    for (const match of page.matchAll(/<Example\b([^>]*?)(\/?)>/g)) {
        const attrs = match[1]
        const selfClosing = match[2] === '/'
        const bodyEnd = selfClosing ? -1 : page.indexOf('</Example>', match.index)
        const body = bodyEnd === -1 ? '' : page.slice(match.index + match[0].length, bodyEnd)
        exampleRanges.push([match.index, bodyEnd === -1 ? match.index : bodyEnd])
        const codeRef =
            attrs.match(/:code="(\w+)"/)?.[1] ??
            body.match(/<CodeView\b[^>]*:code="preformat\((\w+)\)"/)?.[1]
        if (!codeRef) fail(`${componentName}: <Example> without a :code binding in ${pageFile}`)
        sources.push([match.index, attrs, codeRef])
    }
    // A CodeView outside any Example (e.g. the usage snippets on the Icon page), when its
    // code comes from a ?raw import. Inline strings and other bindings are not examples.
    for (const match of page.matchAll(/<CodeView\b([^>]*?)\/?>/g)) {
        if (exampleRanges.some(([start, end]) => match.index > start && match.index < end)) continue
        const attrs = match[1]
        const codeRef = attrs.match(/:code="(?:preformat\()?(\w+)\)?"/)?.[1]
        if (codeRef && rawImports.has(codeRef)) sources.push([match.index, attrs, codeRef])
    }
    sources.sort((a, b) => a[0] - b[0])

    const examples = []
    const ids = new Set()
    for (const [, attrs, codeRef] of sources) {
        const importPath = rawImports.get(codeRef)
        if (!importPath) fail(`${componentName}: cannot resolve example source ${codeRef}`)

        const sourceFile = path.resolve(pageDir, importPath)
        if (!fs.existsSync(sourceFile)) {
            fail(`${componentName}: missing example file ${path.relative(repoRoot, sourceFile)}`)
        }
        const id = path
            .basename(sourceFile, path.extname(sourceFile))
            .replace(/^Ex/, '')
            .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
            .toLowerCase()
        if (ids.has(id)) fail(`${componentName}: duplicate example id ${id}`)
        ids.add(id)

        const title = attrs.match(/(?:^|\s)title="([^"]*)"/)?.[1]
        examples.push({
            id,
            title: title ? decodeEntities(title) : null,
            file: path.relative(repoRoot, sourceFile).split(path.sep).join('/'),
            code: fs.readFileSync(sourceFile, 'utf-8').replace(/\r\n/g, '\n').replace(/\s+$/, '\n'),
        })
    }
    return examples
}

const routes = JSON.parse(fs.readFileSync(path.join(docsDir, 'src/data/routes.json'), 'utf-8'))
const { version } = JSON.parse(fs.readFileSync(path.join(pkgBuefyDir, 'package.json'), 'utf-8'))
const exported = readExportedComponentNames()

const componentDirs = fs
    .readdirSync(componentsDir)
    .filter((n) => fs.statSync(path.join(componentsDir, n)).isDirectory())
    .sort()

const lines = []

lines.push('---')
lines.push('description: Buefy 3 — Vue 3 UI components based on Bulma CSS')
lines.push(`version: ${version}`)
lines.push('---')
lines.push('')
lines.push('# Buefy 3')
lines.push(
    'Buefy is a lightweight library of responsive UI components for Vue.js 3 based on the Bulma CSS framework. Installing the plugin with `app.use(Buefy)` registers every component globally with the `B` prefix (e.g. `<BButton>`, `<BInput>`).',
)
lines.push('')
lines.push('- [Documentation](https://buefy.org)')
lines.push('- [GitHub](https://github.com/buefy/buefy)')
lines.push('')
lines.push('## Installation')
lines.push('```sh')
lines.push('npm install buefy')
lines.push('```')
lines.push('')
lines.push('Register the full library:')
lines.push('```javascript')
lines.push("import { createApp } from 'vue'")
lines.push("import Buefy from 'buefy'")
lines.push("import 'buefy/dist/css/buefy.css'")
lines.push('')
lines.push('const app = createApp(App)')
lines.push('app.use(Buefy)')
lines.push("app.mount('#app')")
lines.push('```')
lines.push('')
lines.push('Or import individual components and register them where they are used:')
lines.push('```javascript')
lines.push("import { BButton, BInput } from 'buefy'")
lines.push('```')
lines.push('')
lines.push('## Usage')
lines.push('1. All components use the `B` prefix: `<BButton>`, `<BInput>`, `<BModal>`, etc.')
lines.push(
    '2. Color/type values follow Bulma class names: `is-primary`, `is-success`, `is-warning`, `is-danger`, `is-info`, `is-dark`, `is-light`',
)
lines.push(
    '3. Size values: `is-small`, `is-medium`, `is-large`; leave the size prop unset for the normal size',
)
lines.push(
    '4. Icons use Material Design Icons (`mdi`) by default; Font Awesome packs (`fa`, `fas`, `far`, `fad`, `fab`, `fal` and the `fa-*` long names) are also supported. Load the icon font separately',
)
lines.push(
    '5. Wrap form inputs in `<BField>` to get labels, messages, grouped layouts, and validation styling',
)
lines.push('')
lines.push('## Components')
lines.push('')

const examplesByComponent = {}
const headings = new Set()
function pushHeading(level, name) {
    if (headings.has(name)) fail(`duplicate component heading ${name}`)
    headings.add(name)
    lines.push(`${level} ${name}`)
}

for (const dir of componentDirs) {
    const apiFile = path.join(componentsDir, dir, 'api', `${dir}.ts`)
    if (!fs.existsSync(apiFile)) fail(`missing API file ${path.relative(repoRoot, apiFile)}`)

    const apiData = parseApiFile(apiFile)
    const route = routes[`documentation/${dir}`]
    if (!route) fail(`missing route documentation/${dir} in packages/docs/src/data/routes.json`)

    const parentName = 'B' + route.title.replace(/\s+/g, '')
    if (!exported.has(parentName)) fail(`${parentName} (${dir}) is not exported by the library`)

    const sections = apiData.map((section) => ({
        section,
        name: resolveComponentName(dir, parentName, section, exported),
    }))
    const own = sections.filter((s) => s.name === parentName)
    if (own.length > 1) fail(`${dir} has more than one API section for ${parentName}`)

    pushHeading('###', parentName)
    if (route.subtitle) lines.push(toCell(route.subtitle).replace(/\\\|/g, '|'))
    lines.push('')
    if (own.length === 1) renderSection(own[0].section, parentName, lines)

    for (const { section, name } of sections) {
        if (name === parentName) continue
        pushHeading('####', name)
        lines.push('')
        renderSection(section, name, lines)
    }

    if (!route.githubPath) fail(`missing githubPath for documentation/${dir} in routes.json`)
    const examples = collectExamples(path.join(docsDir, 'src', route.githubPath), parentName)
    if (examples.length > 0) examplesByComponent[parentName] = examples
}

const outputs = [
    { file: outputPath, content: lines.join('\n').replace(/\n+$/, '') + '\n' },
    {
        file: examplesPath,
        content: JSON.stringify({ version, components: examplesByComponent }, null, 2) + '\n',
    },
]
const exampleCount = Object.values(examplesByComponent).reduce((n, list) => n + list.length, 0)
const summary = `${headings.size} components, ${exampleCount} examples`

let stale = false
for (const { file, content } of outputs) {
    const name = path.basename(file)
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null
    if (current === content) continue
    if (checkOnly) {
        console.error(`generate-mcp: ${name} is out of date`)
        stale = true
    } else {
        fs.writeFileSync(file, content, 'utf-8')
        console.log(`Generated ${name} (${content.length} bytes)`)
    }
}

if (stale) {
    fail('run `npm run generate:mcp` in packages/buefy and commit the result')
}
console.log(checkOnly ? `MCP files are up to date (${summary}).` : `Done (${summary}).`)
