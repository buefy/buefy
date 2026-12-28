import * as fs from 'node:fs'
import * as path from 'node:path'
import type { Plugin } from 'vite'

import {
    charactersOf,
    iconsIn,
    keepIcons,
    readFontAwesome,
    readMdi,
    readSources,
    subset,
    useFonts,
    wordsIn,
} from './siteIcons'

const ID = 'virtual:site-icons.css'

/**
 * Provides `virtual:site-icons.css`: Material Design Icons and Font Awesome with only the icons
 * that the site uses.
 *
 * @remarks
 * The two packs have 9,000 icons, and were more than half of what a page loads. The build looks
 * for the names in the sources, so there is no list to keep. It fails when a finished script uses
 * an icon that the stylesheet lacks. Development has the full packs.
 *
 * The preview of Learn and the Playground is not part of this: its icons come from
 * `runtimePlugin.ts`, because readers can write any name there.
 *
 * @param packages - Folder with all packages of the repository.
 */
export function iconsPlugin(packages: string): Plugin {
    const packs = [readMdi, readFontAwesome].map((read) =>
        read(path.join(packages, '../node_modules')),
    )
    let isBuild = false
    let cache = ''
    /** All icons of the packs, and whether the site has them. */
    const isKept = new Map<string, boolean>()

    async function shrink({ pack, fonts }: (typeof packs)[number], source: string) {
        const characters = charactersOf(pack)
        const words = wordsIn(source, pack.prefix)
        for (const name of characters.keys()) isKept.set(pack.prefix + name, words.has(name))
        const used = [...characters].filter(([name]) => words.has(name))
        const files = await Promise.all(
            fonts.map(async (font) => {
                const file = path.join(cache, `${font.name}.woff2`)
                const characters = used.map(([, character]) => character)
                fs.writeFileSync(file, await subset(font, characters))
                return file
            }),
        )
        return useFonts(keepIcons(pack, words), files)
    }

    return {
        name: 'site-icons',
        configResolved(config) {
            isBuild = config.command === 'build'
            cache = path.join(config.cacheDir, 'site-icons')
        },
        resolveId(id) {
            if (id === ID) return ID
        },
        async load(id) {
            if (id !== ID) return
            if (!isBuild) {
                return packs
                    .map(({ pack, fonts }) =>
                        useFonts(
                            pack.css,
                            fonts.map(({ source }) => source.replace(/\.ttf$/, '.woff2')),
                        ),
                    )
                    .join('\n')
            }
            // Vite takes the fonts from there, and gives them a name with a hash
            fs.mkdirSync(cache, { recursive: true })
            const source = readSources(packages)
            const css = await Promise.all(packs.map((pack) => shrink(pack, source)))
            return css.join('\n')
        },
        generateBundle(_, bundle) {
            const missing = Object.values(bundle).flatMap((file) =>
                file.type === 'chunk'
                    ? [...iconsIn(file.code)]
                          .filter((name) =>
                              packs.some(({ pack }) => isKept.get(pack.prefix + name) === false),
                          )
                          .map((name) => `${file.fileName}: ${name}`)
                    : [],
            )
            if (missing.length) {
                this.error(`The site uses icons that its fonts lack:\n${missing.join('\n')}`)
            }
        },
    }
}
