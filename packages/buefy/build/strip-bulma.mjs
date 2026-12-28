// Takes the rules of Bulma out of a stylesheet of Buefy. See `build-buefy-only.mjs`.
import * as path from 'node:path'
import postcss from 'postcss'
import { compileString } from 'sass'

/**
 * The files of Bulma that Buefy's Sass files load to read a variable or to extend a class. Sass
 * prints the rules of a file that it loads, so they are in `buefy-standalone.css` (#4654).
 */
export const bulmaParts = [
    'base/skeleton',
    'components/dropdown',
    'components/modal',
    'components/navbar',
    'elements/progress',
    'form/input-textarea',
]

/** The CSS of {@link bulmaParts} without Buefy. */
export function compileBulmaParts() {
    return compileString(bulmaParts.map((part) => `@use "bulma/sass/${part}";`).join('\n'), {
        // In the order of the `build:scss-*` scripts, so that both find the same Bulma
        loadPaths: ['../../../node_modules', '../node_modules'].map((folder) =>
            path.resolve(import.meta.dirname, folder),
        ),
        quietDeps: true,
    }).css
}

/** Rules with the same key do the same, for other elements. */
const keyOf = (rule) => {
    const parts = rule.nodes
        .filter((node) => node.type !== 'comment')
        .map((node) => node.toString().replace(/\s+/g, ' '))
    for (let { parent } = rule; parent.type !== 'root'; { parent } = parent) {
        parts.unshift(`@${parent.name} ${parent.params}`)
    }
    return parts.join('\n')
}

/** The rules and the `@keyframes`, but not the steps in `@keyframes`. */
const rulesOf = (root) => {
    const rules = []
    root.walk((node) => {
        if (node.type === 'atrule' && node.name.endsWith('keyframes')) {
            const steps = node.toString().replace(/\s+/g, ' ')
            rules.push({ node, key: steps, selectors: [node.params] })
        } else if (node.type === 'rule' && !node.parent.name?.endsWith('keyframes')) {
            rules.push({ node, key: keyOf(node), selectors: node.selectors })
        }
    })
    return rules
}

const remove = (node) => {
    const { parent } = node
    node.remove()
    if (parent.type !== 'root' && parent.nodes.length === 0) remove(parent)
}

/**
 * Returns the stylesheet without the rules of `bulma`, which Sass has to have compiled in the same
 * way. Of a rule that Buefy extends, the selectors of Buefy stay.
 *
 * @throws If a rule of `bulma` is missing in the stylesheet. Then the two don't belong together,
 * and rules of Bulma would stay without anyone noticing.
 */
export function stripBulma(css, bulma) {
    const root = postcss.parse(css)
    const rules = Map.groupBy(rulesOf(root), ({ key }) => key)

    for (const { key, selectors } of rulesOf(postcss.parse(bulma))) {
        const candidates = rules.get(key) ?? []
        // Only the first one: a later copy is a rule of Buefy, which may be there on purpose
        const index = candidates.findIndex((rule) =>
            selectors.every((selector) => rule.selectors.includes(selector)),
        )
        if (index < 0) {
            throw new Error(`This rule of Bulma is not in the stylesheet: ${selectors.join(', ')}`)
        }
        const [{ node, selectors: all }] = candidates.splice(index, 1)
        const own = all.filter((selector) => !selectors.includes(selector))
        if (own.length > 0) node.selectors = own
        else remove(node)
    }

    // The lines are not the ones of the source map any more
    root.walkComments((comment) => {
        if (comment.text.startsWith('# sourceMappingURL=')) comment.remove()
    })
    return root.toString()
}
