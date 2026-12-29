import { globSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { expect, it } from 'vitest'

import routes from '@/data/routes'

const OWN = /^src\/(learn\/|pages\/(learn\/|Playground\.vue$)|templates\/Learn\.vue$|data\/learn\b)/
/** The list, and the lessons, which other pages load too. */
const LINKS = ['src/learn/docs.ts', 'src/data/learn.ts']
/** Runs in the build, for `runtimePlugin.ts`, and `docs.ts` would bring it into the browser. */
const BUILD_ONLY = 'src/icons/siteIcons'

const sources = globSync('src/**/*.{vue,ts}').filter((file) => !file.endsWith('.spec.ts'))

it('has all pages of Learn below one address, next to the Playground', () => {
    const pages = Object.values(routes).filter(({ githubPath }) =>
        /^pages\/(learn\/|Playground)/.test(githubPath ?? ''),
    )
    expect(pages.length).toBeGreaterThan(2)
    for (const { path } of pages) expect(path).toMatch(/^\/(learn(\/.+)?|playground)$/)
})

it('is linked through the names of its routes', () => {
    // Then only the routes have to change when Learn moves
    const typed = sources.filter((file) =>
        /["'`]\/(learn|playground)["'`/#?]/.test(readFileSync(file, 'utf-8')),
    )
    expect(typed).toEqual([])
})

it('takes from the rest of the docs only what `docs.ts` lists', () => {
    const others = sources
        .filter((file) => OWN.test(file) && !LINKS.includes(file))
        .flatMap((file) =>
            [
                ...readFileSync(file, 'utf-8').matchAll(
                    /(?:from|import)[\s(]*['"]([@.]+\/[^'"]+)['"]/g,
                ),
            ]
                .map(([, target]) =>
                    target.startsWith('@/')
                        ? target.replace('@', 'src')
                        : posix.join(posix.dirname(file), target),
                )
                .filter((target) => !OWN.test(target) && target !== BUILD_ONLY)
                .map((target) => `${file}: ${target}`),
        )
    expect(others).toEqual([])
})
