// Takes out the colors that Bulma repeats. Its stylesheet has the whole list for light mode three
// times: on `:root`, on `:root` if the system is light, and on `[data-theme=light]`. They are too
// far apart for gzip, so each copy costs about 5 kB.
//
// Usage: node build/merge-light-colors.mjs <file.css>
import * as fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import postcss from 'postcss'

const keyOf = (rule) =>
    [
        rule.parent.type === 'atrule' ? `@${rule.parent.name} ${rule.parent.params}` : '',
        ...rule.selectors.map((selector) => selector.replace(/["']/g, '')).sort(),
    ].join('|')

const ROOT = '|:root'
const SYSTEM_LIGHT = '@media (prefers-color-scheme: light)|:root'
const LIGHT = '|.theme-light|[data-theme=light]'

/**
 * Rules that may be for an element that holds the colors: the root, or a part with its own theme.
 * One too many only means that a repeated color stays.
 */
const isHost = (rule) => /:root|html|\[data-theme|\.theme-/.test(rule.selector)

/** The values that count: the last one of each property. */
const valuesOf = (rule) =>
    new Map(
        rule.nodes
            .filter(({ type }) => type === 'decl')
            .map(({ prop, value, important }) => [prop, important ? `${value} !important` : value]),
    )

/**
 * Returns the PostCSS root without the repeated colors. What an element gets stays the same: a
 * color stays if a rule in between sets it too, because the later copy has to win there.
 *
 * @throws If a rule is missing, or the light theme doesn't set all that `:root` sets. Then Bulma has
 * changed, and this has to be checked again.
 */
export function mergeLightColors(root) {
    const hosts = []
    root.walkRules((rule) => {
        if (isHost(rule)) hosts.push(rule)
    })
    const find = (key) => {
        // The longest one: there can be small rules for the same element
        const [rule] = hosts
            .filter((host) => keyOf(host) === key)
            .sort((a, b) => b.nodes.length - a.nodes.length)
        if (!rule) throw new Error(`The stylesheet has no rule for ${key}`)
        return rule
    }
    const [base, system, light] = [ROOT, SYSTEM_LIGHT, LIGHT].map(find)
    const values = valuesOf(base)
    const lightValues = valuesOf(light)
    for (const prop of values.keys()) {
        if (!lightValues.has(prop)) throw new Error(`The light theme does not set ${prop}`)
    }

    for (const copy of [light, system]) {
        const between = hosts.slice(hosts.indexOf(base) + 1, hosts.indexOf(copy))
        const changed = new Set(
            between.flatMap((rule) =>
                [...valuesOf(rule)]
                    .filter(([prop, value]) => rule !== system || values.get(prop) !== value)
                    .map(([prop]) => prop),
            ),
        )
        for (const [prop, value] of valuesOf(copy)) {
            if (values.get(prop) !== value || changed.has(prop)) continue
            for (const node of copy.nodes.filter((decl) => decl.prop === prop)) node.remove()
        }
    }
    base.selectors = [...base.selectors, ...light.selectors]
    for (const copy of [light, system]) {
        if (copy.nodes.length > 0) continue
        const { parent } = copy
        copy.remove()
        if (parent.type === 'atrule' && parent.nodes.length === 0) parent.remove()
    }
    return root
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    const [file] = process.argv.slice(2)
    if (!file) {
        console.error('Usage: node build/merge-light-colors.mjs <file.css>')
        process.exit(1)
    }
    const plugin = {
        postcssPlugin: 'merge-light-colors',
        Once: (root) => void mergeLightColors(root),
    }
    const result = await postcss([plugin]).process(fs.readFileSync(file, 'utf-8'), {
        from: file,
        to: file,
        map: { inline: false, sourcesContent: false },
    })
    fs.writeFileSync(file, result.css)
    fs.writeFileSync(`${file}.map`, result.map.toString())
}
