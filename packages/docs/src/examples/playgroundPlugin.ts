import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

/**
 * What the Playground can't do: its result has only Vue, Buefy and Material Design Icons, and
 * loads nothing from other sites.
 */
const OBSTACLES: Record<string, RegExp> = {
    'another package or file': /^import\s(?:[^'"]*\sfrom\s+)?['"](?!(?:vue|buefy)['"])/m,
    'a router': /router-link|RouterLink|\$route/,
    Sass: /<style[^>]*\slang="s[ac]ss"/,
    // Its Vue has no compiler. The one of the Playground only reads whole files.
    'a template in a text': /\btemplate:\s*[`'"]/,
    'another icon pack': /(?<![:\w-])(?:icon-)?pack="(?!mdi)|\biconPack:\s*'(?!mdi)/,
    'a theme of Buefy': /'(?:ocean|night)'/,
    // Not those in a link, because the reader opens it
    'another site': /(?<!\shref=")https?:\/\/(?!buefy\.org\/)/,
    'a file of these docs': /['"]\/src\//,
}

const withoutComments = (code: string) => code.replace(/<!--.*?-->|\/\*.*?\*\/|^\s*\/\/.*?$/gms, '')

/**
 * Says why an example can't run in the Playground.
 *
 * @returns `null` when nothing speaks against it.
 */
export function findObstacle(code: string): string | null {
    const text = withoutComments(code)
    return Object.keys(OBSTACLES).find((name) => OBSTACLES[name].test(text)) ?? null
}

/** The mark on the component of an example. */
export interface MarkedExample {
    runsInPlayground?: boolean
}

/**
 * Marks the examples that run in the Playground, for the button in `Example.vue`. The mark is on
 * the component, so that no page has to say it and the browser needn't read the code.
 */
export function playgroundPlugin(): Plugin {
    return {
        name: 'playground-examples',
        // After Vue, whose plugin names the component `_sfc_main`
        enforce: 'post',
        transform(code, id) {
            if (!/\/examples\/[^/]+\.vue$/.test(id) || id.includes('/src/learn/')) return
            if (findObstacle(readFileSync(id, 'utf8'))) return
            if (!/\b_sfc_main\b/.test(code)) this.error(`Found no component to mark in ${id}`)
            const mark: keyof MarkedExample = 'runsInPlayground'
            return { code: `${code}\n_sfc_main.${mark} = true`, map: null }
        },
    }
}
