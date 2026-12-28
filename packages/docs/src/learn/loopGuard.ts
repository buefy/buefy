import { babelParse, extractIdentifiers, MagicString, walk } from 'vue/compiler-sfc'

/** The function that the preview defines, and that {@link addGuards} puts into the code. */
export const GUARD_NAME = '__stopEndlessCode'

interface Name {
    name?: string
    value?: string
}
interface Node {
    type: string
    start: number
    end: number
    body?: Node
    callee?: Node
    arguments?: Source[]
    source?: Source | null
    declaration?: (Node & { id?: Name; declarations?: { id: unknown }[] }) | null
    exported?: Name
    specifiers?: { type: string; imported?: Name; local?: Name; exported?: Name }[]
}
interface Source extends Node {
    value: string
}

export interface Import {
    module: string
    /** What it takes from the module. `default` is one of them. */
    names: string[]
    /** Whether it passes on all names of the module, as in `export * from`. */
    isAll: boolean
}

export interface GuardedCode {
    /** The code in pieces. Where a number is, the address of that one of `imports` goes. */
    parts: (string | number)[]
    /**
     * The start of each guarded loop or function, such as `while (true)`, by the text that its
     * guard passes on.
     */
    places: Record<string, string>
    imports: Import[]
    exports: string[]
}

const LOOPS = [
    'ForStatement',
    'ForInStatement',
    'ForOfStatement',
    'WhileStatement',
    'DoWhileStatement',
]
const FUNCTIONS = [
    'FunctionDeclaration',
    'FunctionExpression',
    'ArrowFunctionExpression',
    'ObjectMethod',
    'ClassMethod',
    'ClassPrivateMethod',
]

const nameOf = (name?: Name) => name?.name ?? name?.value ?? ''

function exportsOf(node: Node): string[] {
    if (node.type === 'ExportDefaultDeclaration') return ['default']
    if (node.type === 'ExportAllDeclaration') return node.exported ? [nameOf(node.exported)] : []
    if (node.type !== 'ExportNamedDeclaration') return []
    const { declaration, specifiers = [] } = node
    const variables = (declaration?.declarations ?? []).flatMap(({ id }) =>
        extractIdentifiers(id as Parameters<typeof extractIdentifiers>[0]),
    )
    return [
        ...specifiers.map(({ exported }) => nameOf(exported)),
        ...variables.map(({ name }) => name),
        ...(declaration?.id ? [nameOf(declaration.id)] : []),
    ]
}

/** The names that an import, or an export with `from`, takes from the other module. */
const takenNames = ({ type, specifiers = [] }: Node) =>
    specifiers.flatMap((specifier) => {
        if (type === 'ExportNamedDeclaration') return nameOf(specifier.local)
        if (specifier.type === 'ImportDefaultSpecifier') return 'default'
        return specifier.imported ? nameOf(specifier.imported) : []
    })

/** The text after `import`, `from` or in `import()`, unless the code puts it together. */
function sourceOf(node: Node): Source | undefined {
    const source = node.callee?.type === 'Import' ? node.arguments?.[0] : node.source
    return source?.type === 'StringLiteral' ? source : undefined
}

/**
 * Adds a call to every loop and function, which throws when the code runs for too long. Also
 * lists what the module imports and exports, so that the code is only parsed once.
 *
 * @remarks
 * A browser can't stop code from outside, and some run the preview in the same process as the
 * page. There an endless loop freezes the page too, so the code has to stop by itself. Functions
 * are included for recursion and for loops inside Vue, such as `v-for`. Code that hangs inside
 * a single call of the browser, such as a slow regular expression, is not stopped.
 *
 * @param js - A module without TypeScript.
 * @param file - Path of the module, for the names of the places.
 */
export function addGuards(js: string, file: string): GuardedCode {
    const code = new MagicString(js)
    const places: GuardedCode['places'] = {}
    const imports: Import[] = []
    const exports: string[] = []
    const sources: Source[] = []

    let count = 0
    const guard = (node: Node) => {
        const id = `${file}:${count++}`
        places[id] = js.slice(node.start, node.body!.start).replace(/\s+/g, ' ').trim()
        return `${GUARD_NAME}(${JSON.stringify(id)})`
    }
    const isBlock = (node: Node) => node.type === 'BlockStatement'
    const isGuarded = (node: Node) =>
        !!node.body && (LOOPS.includes(node.type) || FUNCTIONS.includes(node.type))

    walk(babelParse(js, { sourceType: 'module' }).program, {
        enter(current: unknown) {
            const node = current as Node
            exports.push(...exportsOf(node))
            const source = sourceOf(node)
            if (source) {
                const isAll = node.type === 'ExportAllDeclaration' && !node.exported
                imports.push({ module: source.value, names: takenNames(node), isAll })
                sources.push(source)
            }
            if (!isGuarded(node)) return
            const { body } = node
            if (isBlock(body!)) code.appendLeft(body!.start + 1, `${guard(node)};`)
            else if (LOOPS.includes(node.type)) code.appendLeft(body!.start, `{${guard(node)};`)
            else code.appendLeft(body!.start, `(${guard(node)},`)
        },
        // The end comes after the children, so that brackets at the same place close in order
        leave(current: unknown) {
            const node = current as Node
            if (!isGuarded(node) || isBlock(node.body!)) return
            code.appendLeft(node.body!.end, LOOPS.includes(node.type) ? '}' : ')')
        },
    })

    // Split at marks and not at positions, where a guard next to an import could get lost
    const MARK = '\u0000'
    sources.forEach(({ start, end }, index) => {
        code.overwrite(start, end, `${MARK}${index}${MARK}`)
    })
    const parts = code
        .toString()
        .split(new RegExp(`${MARK}(\\d+)${MARK}`))
        .map((part, index) => (index % 2 ? Number(part) : part))
    return { parts, places, imports, exports }
}
