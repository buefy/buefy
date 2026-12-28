/**
 * Does the steps of a lesson with the code that its text shows, as a reader does who follows them
 * to the letter. So a mistake in the text fails a test, and not only one in the solution.
 */
import type { VueWrapper } from '@vue/test-utils'

import { CodeView } from '@/learn/docs'

/** What the text says in one step. */
export interface Said {
    /** Returns a block of code. */
    shown: (index: number) => string
    /** Returns the code, and throws if the sentences of the step don't have it. */
    inline: (code: string) => string
    /** The blocks of code in the hint of the lesson. */
    hint: string[]
    /** The file that the reader is in: the one that this step names first, or else the last one. */
    file: string
    /** The steps before this one, for "do the same" and the like. */
    before: Said[]
}

/** Changes the code of the file in {@link Said.file} as the step says. */
export type Step = (code: string, said: Said) => string

/** By the name of the lesson's folder, in the order of the list in the text. */
export type Steps = Record<string, Step[]>

/** Finds the place that a step names. Without one, the reader can't find it either. */
function find(code: string, what: string | RegExp) {
    const found = typeof what === 'string' ? code.includes(what) && what : what.exec(code)?.[0]
    if (!found) throw new Error(`The code of the lesson has no ${what}`)
    return found
}

export function replace(code: string, what: string | RegExp, by: string) {
    find(code, what)
    return code.replace(what, () => by)
}

export const insertBefore = (code: string, what: string | RegExp, added: string) =>
    replace(code, what, `${added}\n${find(code, what)}`)

export const insertAfter = (code: string, what: string | RegExp, added: string) =>
    replace(code, what, `${find(code, what)}\n${added}`)

/**
 * Adds attributes to the first element of a kind.
 *
 * @param tag - As the text names it, such as `<b-table>`.
 * @param after - The attribute that is before them in the solution, where the order is ours.
 */
export function addTo(code: string, tag: string, attributes: string, after = '') {
    const start = find(code, new RegExp(`${tag.slice(0, -1)}(?=\\s)[^>]*`))
    const place = after || tag.slice(0, -1)
    return replace(code, start, insertAfter(start, place, attributes))
}

/**
 * Reads the steps, and the hint, from the text of a lesson.
 *
 * @param file - The file that is open at the start.
 * @returns Also the blocks of code that no step has asked for yet. The hint is not one of them.
 */
export function readSteps(text: VueWrapper, file: string) {
    const blocks = text.findAllComponents(CodeView)
    const blocksIn = (parent: Element) => blocks.filter(({ element }) => parent.contains(element))
    const codeOf = (block: (typeof blocks)[number]) => block.props('code') ?? ''

    const hintBlocks = blocksIn(text.get('details').element)
    const hint = hintBlocks.map(codeOf)
    const unused = new Set(blocks.filter((block) => !hintBlocks.includes(block)))
    const said: Said[] = []
    for (const [i, { element }] of text.findAll('ol > li').entries()) {
        const words = [...element.querySelectorAll('p code')].map((code) => code.textContent)
        const own = blocksIn(element)
        // Only the first sentences send the reader to a file. Those below the code explain it
        const [named] = /(?<=src\/)[\w/-]+\.\w+/.exec(element.querySelector('p')!.textContent) ?? []
        file = named ?? file
        said.push({
            shown: (index) => {
                if (!own[index]) throw new Error(`Step ${i + 1} has no block of code ${index}`)
                unused.delete(own[index])
                return codeOf(own[index])
            },
            inline: (code) => {
                if (words.includes(code)) return code
                throw new Error(`Step ${i + 1} doesn't say ${code}`)
            },
            hint,
            file,
            before: [...said],
        })
    }
    return { said, hint, unused: () => [...unused].map(codeOf) }
}

/**
 * The code without what Prettier decides, because readers don't format like it. A space between
 * two words stays.
 */
export const unformatted = (code: string) =>
    code
        .replace(/\s+/g, ' ')
        .replace(/ ?([^\w ]) ?/g, '$1')
        .replace(/,(?=[}\])])/g, '')
