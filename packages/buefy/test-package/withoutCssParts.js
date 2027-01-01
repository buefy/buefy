// Takes the code for the `cssAdapter` option out of Buefy, to measure what it costs an app that has
// no adapter.

/** The place of the classes among the arguments, which is what stays. */
const CLASSES_AT = new Map([
    ['buefyClass', 1],
    ['getRootPartAttrs', 2],
])

/** Calls `visit` for each node that has a `type`, from the outside in. */
function walk(node, visit) {
    if (!node || typeof node !== 'object') return
    if (node.type && visit(node) === false) return
    for (const child of Object.values(node)) walk(child, visit)
}

/**
 * A plugin for Vite. It replaces each call for a part with the classes of Buefy. Nothing imports
 * the code that reads the option then.
 *
 * @param parts - A set that gets the names of the parts.
 */
export const withoutCssParts = (parts = new Set()) => ({
    name: 'without-css-parts',
    transform(code, id) {
        if (!id.includes('/buefy/dist/')) return undefined
        const edits = []
        const getText = ({ start, end }) => code.slice(start, end)
        const getName = ({ key, name, property }) => (key ?? property)?.name ?? name
        walk(this.parse(code), (node) => {
            if (node.type === 'Property') {
                if (getName(node) !== 'buefyClass') return undefined
                // with the comma
                edits.push({ start: node.start, end: node.end + 1, text: '' })
                return false
            }
            if (node.type !== 'CallExpression') return undefined
            const name = getName(node.callee)
            const at = CLASSES_AT.get(name)
            if (at === undefined) return undefined
            for (const [part] of getText(node.arguments[at - 1]).matchAll(/(?<=")[a-z.-]+(?=")/g)) {
                parts.add(part)
            }
            const classes = node.arguments[at] ? getText(node.arguments[at]) : 'void 0'
            edits.push({ ...node, text: at === 2 ? `({ class: ${classes} })` : classes })
            return false
        })
        for (const { start, end, text } of edits.sort((a, b) => b.start - a.start)) {
            code = code.slice(0, start) + text + code.slice(end)
        }
        return { code, map: null }
    },
})
