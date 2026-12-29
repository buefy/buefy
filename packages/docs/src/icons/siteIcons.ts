import * as fs from 'node:fs'
import * as path from 'node:path'
import subsetFont from 'subset-font'

/** An icon font as its package ships it. */
export interface IconPack {
    /** What the class of an icon starts with, such as `mdi-`. */
    prefix: string
    css: string
    /** The rule of one icon. The first group has its selectors, the second its character. */
    rule: RegExp
}

export interface FontFile {
    /** Name of the file with only the icons of the site. */
    name: string
    /** The TTF, because the tool reads it faster than the WOFF2. Both have the same shapes. */
    source: string
}

const MDI_RULE = /((?:\.mdi-[\w-]+::?before,?\s*)+)\{\s*content:\s*"([^"]+)";?\s*\}/g
const FA_RULE = /((?:\.fa-[\w-]+,?\s*)+)\{\s*--fa:\s*"([^"]+)";?\s*\}/g

const readText = (file: string) => fs.readFileSync(file, 'utf8')

/** `modules` is the `node_modules` folder of the repository. */
export function readMdi(modules: string) {
    const folder = path.join(modules, '@mdi/font')
    const pack: IconPack = {
        prefix: 'mdi-',
        css: readText(path.join(folder, 'css/materialdesignicons.css')).replace(
            /\/\*# sourceMappingURL=.*?\*\//,
            '',
        ),
        rule: MDI_RULE,
    }
    const fonts: FontFile[] = [
        {
            name: 'icons-mdi',
            source: path.join(folder, 'fonts/materialdesignicons-webfont.ttf'),
        },
    ]
    return { pack, fonts }
}

export function readFontAwesome(modules: string) {
    const folder = path.join(modules, '@fortawesome/fontawesome-free')
    const pack: IconPack = {
        prefix: 'fa-',
        css: ['fontawesome', 'regular', 'solid', 'brands']
            .map((name) => readText(path.join(folder, `css/${name}.css`)))
            .join('\n'),
        rule: FA_RULE,
    }
    // In the order of the stylesheets
    const fonts: FontFile[] = ['fa-regular-400', 'fa-solid-900', 'fa-brands-400'].map((name) => ({
        name: `icons-${name}`,
        source: path.join(folder, `webfonts/${name}.ttf`),
    }))
    return { pack, fonts }
}

/** Reads the text of a CSS string: `\F01C9`, or `\!` for a character with a meaning in CSS. */
function unescapeCss(text: string) {
    return text.replace(/\\(?:([\da-f]{1,6})\s?|(.))/gi, (_, code, character) =>
        code ? String.fromCodePoint(parseInt(code, 16)) : character,
    )
}

/** Names of the icons in the selectors of a rule, without the prefix. */
const namesIn = (selectors: string, prefix: string) =>
    selectors.split(',').map(
        (selector) =>
            selector
                .trim()
                .slice(prefix.length + 1)
                .split(':')[0],
    )

/** The character of every icon of a pack, by name. */
export function charactersOf({ css, rule, prefix }: IconPack): Map<string, string> {
    const characters = new Map<string, string>()
    for (const [, selectors, text] of css.matchAll(rule)) {
        for (const name of namesIn(selectors, prefix)) characters.set(name, unescapeCss(text))
    }
    // Without them the site would lose all of its icons, for example after an update
    if (characters.size < 500) {
        throw new Error(`The stylesheet of "${prefix}" has changed: adapt siteIcons.ts`)
    }
    return characters
}

/**
 * All words of the sources that could be the name of an icon.
 *
 * @remarks
 * Any word counts, also in a sentence. So an icon can't be missed because its name is in a list,
 * a condition or a prop with a new name, and the words too many cost a few kB in all.
 */
export function wordsIn(source: string, prefix: string): Set<string> {
    const words = source.match(/(?<![\w-])[a-z\d]+(?:-[a-z\d]+)*(?![\w-])/g) ?? []
    return new Set(
        words.map((word) => (word.startsWith(prefix) ? word.slice(prefix.length) : word)),
    )
}

/** The stylesheet of a pack without the rules of the icons that are not in `names`. */
export function keepIcons({ css, rule, prefix }: IconPack, names: Set<string>): string {
    return css.replace(rule, (text, selectors: string) => {
        const used = selectors
            .split(',')
            .filter((selector) => namesIn(selector, prefix).some((name) => names.has(name)))
        return used.length ? used.join(',').trim() + text.slice(selectors.length) : ''
    })
}

/** For `unicode-range`. */
export const rangeOf = (characters: Iterable<string>) =>
    [...characters].map((text) => `U+${text.codePointAt(0)!.toString(16)}`).join(',')

/**
 * What {@link keepIcons} leaves out: a stylesheet to add later, with the other icons.
 *
 * @remarks
 * Its fonts are only for the characters that the small ones lack. So the browser loads one when
 * such an icon is on the page, and the icons that are there already don't flicker.
 */
export function otherIcons(pack: IconPack, names: Set<string>, files: string[]): string {
    const { css, rule, prefix } = pack
    const all = [...charactersOf(pack)]
    const kept = new Set(all.filter(([name]) => names.has(name)).map(([, character]) => character))
    const range = rangeOf(
        new Set(all.map(([, character]) => character).filter((character) => !kept.has(character))),
    )
    const faces = (css.match(/@font-face\s*{[^}]*}/g) ?? []).join('\n')
    const rules = [...css.matchAll(rule)].map(([text, selectors]) => {
        const other = selectors
            .split(',')
            .filter((selector) => namesIn(selector, prefix).some((name) => !names.has(name)))
        return other.length ? other.join(',').trim() + text.slice(selectors.length) : ''
    })
    return useFonts(faces, files).replace(/;?\s*}/g, `;unicode-range:${range}}`) + rules.join('\n')
}

/** Gives the `@font-face` rules of a stylesheet these files, in the same order. */
export function useFonts(css: string, files: string[]): string {
    let count = 0
    const result = css.replace(/@font-face\s*{[^}]*}/g, (rule) => {
        // Windows has backslashes, which mean something else in CSS
        const file = files[count++]?.replace(/\\/g, '/')
        return rule
            .replace(/\bsrc:[^;]*;\s*(?=src:)/, '') // the first one of two is for old browsers
            .replace(/\bsrc:[^;}]*/, () => `src: url("${file}") format("woff2")`)
    })
    if (count !== files.length) {
        throw new Error(`Expected ${files.length} fonts in a stylesheet of icons, got ${count}`)
    }
    return result
}

/** Everything before the private characters that nearly all icons have. */
const TEXT = Array.from({ length: 0x3000 - 0x20 }, (_, i) => String.fromCharCode(0x20 + i)).join('')

/**
 * Makes a WOFF2 with only these characters. It leaves out those that the font doesn't have.
 *
 * @remarks
 * The letters and signs of Font Awesome always stay. On Linux and Android the browser fits the
 * lines of an icon such as "minus" to the pixels by the shapes of the letters, so without them it
 * looks a little different.
 */
export function subset({ source }: FontFile, characters: Iterable<string>): Promise<Uint8Array> {
    return subsetFont(fs.readFileSync(source), TEXT + [...characters].join(''), {
        targetFormat: 'woff2',
    })
}

/** The text of all files of the docs and the library that can name an icon. */
export function readSources(packages: string): string {
    return ['docs/src', 'buefy/src']
        .flatMap((folder) =>
            fs
                .readdirSync(path.join(packages, folder), { recursive: true, encoding: 'utf8' })
                .filter((file) => /\.(vue|[jt]s|json)$/.test(file) && !/\.spec\.ts$/.test(file))
                .map((file) => readText(path.join(packages, folder, file))),
        )
        .join('\n')
}

/**
 * Names of icons that a script uses as an icon, for example `icon-left="check"`, `icon: "check"`
 * or `mdi-check`.
 *
 * @remarks
 * Only a second look, at what the visitor gets. It doesn't see a name in a condition, in a
 * variable or in a prop with another name, which {@link wordsIn} finds in the sources.
 */
export function iconsIn(code: string): Set<string> {
    const names = new Set<string>()
    const uses = [
        /\bicon(?:-?(?:left|right|prev|next))?["']?\s*[:=]\s*\\?["'`]([a-z\d]+(?:-[a-z\d]+)*)\\?["'`]/gi,
        /(?<![\w-])(?:mdi|fa)-([a-z\d]+(?:-[a-z\d]+)*)(?![\w-])/g,
    ]
    for (const use of uses) for (const [, name] of code.matchAll(use)) names.add(name)
    return names
}
