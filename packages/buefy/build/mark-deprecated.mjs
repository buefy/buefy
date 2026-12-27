import ts from 'typescript'

/** `vue-tsc` writes out these type arguments property by property. */
const PROP_TABLES = ['DefineComponent', 'ExtractPropTypes']

function deprecation(node, source) {
    const tag = ts.getJSDocDeprecatedTag(node)
    if (!tag) return undefined
    return node.getFullText(source).match(/\/\*\*[\s\S]*?\*\//)?.[0]
}

/**
 * Copies the `@deprecated` comment of a prop to every declaration of that prop in the type of
 * the same component.
 *
 * @remarks
 * The type of a component declares a prop several times: in its options, in those of its mixins,
 * and in the list of default values. Only the first one keeps the comment, and editors show a
 * property as deprecated only if every declaration says so (#4661). Props of a component that is
 * nested in the type are another component's, and stay as they are.
 *
 * @throws If it finds nothing to copy, or a declaration that it didn't reach. Both mean that
 * `vue-tsc` writes the types in a new way, and editors would stop showing the deprecations.
 */
export function markDeprecated(dts) {
    const source = parse(dts)
    const insertions = []

    for (const statement of source.statements) {
        const comments = new Map()
        const unmarked = []

        for (const node of ownProperties(statement)) {
            if (!isInPropTable(node)) continue
            const name = node.name.getText(source)
            const comment = deprecation(node, source)
            if (comment) comments.set(name, comment)
            else unmarked.push(node)
        }

        for (const node of unmarked) {
            const comment = comments.get(node.name.getText(source))
            if (comment) insertions.push([node.getStart(source), `${comment}\n`])
        }
    }

    if (!insertions.length) throw new Error('markDeprecated: found no comment to copy')

    // from the end, so that the earlier positions stay right
    const result = insertions
        .sort(([a], [b]) => b - a)
        .reduce((text, [at, comment]) => text.slice(0, at) + comment + text.slice(at), dts)
    assertAllMarked(result)
    return result
}

function assertAllMarked(dts) {
    const source = parse(dts)

    for (const statement of source.statements) {
        const properties = ownProperties(statement)
        const deprecated = new Set(
            properties
                .filter((node) => deprecation(node, source))
                .map((node) => node.name.getText(source)),
        )
        const missed = properties.find(
            (node) => deprecated.has(node.name.getText(source)) && !deprecation(node, source),
        )
        if (missed) {
            const { line } = source.getLineAndCharacterOfPosition(missed.getStart(source))
            throw new Error(
                `markDeprecated: \`${missed.name.getText(source)}\` on line ${line + 1} lacks @deprecated`,
            )
        }
    }
}

const parse = (dts) => ts.createSourceFile('buefy.d.ts', dts, ts.ScriptTarget.Latest, true)

/**
 * The properties of a type, without those inside of its properties, methods and parameters: they
 * belong to other types, such as that of a nested component.
 */
function ownProperties(statement) {
    const found = []
    const visit = (node) => {
        if (ts.isPropertySignature(node)) found.push(node)
        else if (!ts.isMethodSignature(node) && !ts.isParameter(node)) ts.forEachChild(node, visit)
    }
    visit(statement)
    return found
}

function isInPropTable(node) {
    const table = node.parent.parent
    return (
        ts.isTypeReferenceNode(table) &&
        PROP_TABLES.includes(table.typeName.getText(table.getSourceFile()))
    )
}
