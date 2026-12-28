/** Something that went wrong with the reader's code, in words for the reader. */
export interface Problem {
    /**
     * `compile` means that the code can't run. The others come from the running code. `missing` is
     * a component that doesn't exist: the rest works, but the result is not what the reader wants.
     */
    kind: 'compile' | 'runtime' | 'missing' | 'warning'
    message: string
    /** Path of the file. Missing when it isn't known. */
    file?: string
    /** Line in the file, from 1. Missing when it isn't known. */
    line?: number
}

/** Line of the only place with this text, or `undefined`. */
export function findLine(source: string, text: string): number | undefined {
    const index = text ? source.indexOf(text) : -1
    if (index < 0 || source.indexOf(text, index + 1) >= 0) return undefined
    return source.slice(0, index).split('\n').length
}

/** Line of the first use of this tag in the template of a `.vue` file. */
export function findTag(source: string, tag: string): number | undefined {
    const start = Math.max(0, source.search(/^<template/m))
    // Comments keep their length. One without an end goes on to the end of the file, which also
    // keeps this quick for code with thousands of them.
    const template = source
        .slice(start)
        .replace(/<!--[\s\S]*?(?:-->|$)/g, (comment) => comment.replace(/\S/g, ' '))
    for (let at = -1; (at = template.indexOf(`<${tag}`, at + 1)) >= 0;) {
        const next = template[at + tag.length + 1]
        if (!next || /[\s/>]/.test(next)) {
            return source.slice(0, start + at).split('\n').length
        }
    }
    return undefined
}

/** Line of the first import of this module. */
export function findImport(source: string, module: string): number | undefined {
    const quoted = [`'${module}'`, `"${module}"`]
    const index = source.split('\n').findIndex((line) => quoted.some((text) => line.includes(text)))
    return index < 0 ? undefined : index + 1
}

const EXPLANATIONS: [pattern: RegExp, text: string][] = [
    [
        /typescript` is required as a peer dep/i,
        'Here the types of defineProps and defineEmits have to be in the same file.',
    ],
    [
        /invalid end tag/i,
        'This end tag has no start tag, so there may be one too many. Remove it, or add its start tag.',
    ],
    [
        /error parsing javascript expression/i,
        'The template has an expression that is not valid. Look for a missing quote, bracket or operator.',
    ],
    [
        /missing end tag|unexpected eof in tag/i,
        'A tag is not closed. It needs an end tag, or “/>” at its end.',
    ],
    [/at least one <template> or <script>/i, 'The file needs a <template> with what to show.'],
    [
        // Without a suggestion
        /^there is no component “[^”]*”\.$/i,
        'Compare the name with the docs, and import your own components.',
    ],
    [
        /does not provide an export named|doesn't provide an export named/i,
        'The import has a name that the package doesn’t know. Compare it with the docs.',
    ],
    [
        /was accessed during render but is not defined/i,
        'The template uses a name that <script setup> doesn’t have.',
    ],
]

/** Only the start counts. Code from a link can cause messages of any length. */
const MAX_EXPLAINED = 1000

/** A plain sentence for the most common messages of Vue and the browser, which stay as they are. */
export function explain(message: string): string | undefined {
    const start = message.slice(0, MAX_EXPLAINED)
    return EXPLANATIONS.find(([pattern]) => pattern.test(start))?.[1]
}
