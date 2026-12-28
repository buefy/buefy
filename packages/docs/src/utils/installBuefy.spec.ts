import { readdirSync, readFileSync } from 'node:fs'
import { createApp } from 'vue'
import { describe, expect, it } from 'vitest'

import { installBuefy } from './installBuefy'

/** The components of the docs that many pages use. */
const DOCS = ['ApiView', 'CodeView', 'Example', 'SectionTitle', 'StackBlitzEdit', 'VariablesView']

const toPascal = (tag: string) =>
    tag.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase())

/** Components in the template of a file that its script doesn't import. */
function findUnknown(source: string): string[] {
    const code = source.replace(/<!--[\s\S]*?-->/g, '')
    // Those of slots are inside of it, and indented
    const [template] = /^<template[\s\S]*?^<\/template>/m.exec(code) ?? ['']
    const script = code.replace(template, '')
    const markup = template.replace(/`(?:\\.|[^`\\])*`/g, '')
    const used = [...markup.matchAll(/<(b-[a-z-]+|[A-Z]\w+)(?=[\s/>])/g)]
        .map(([, tag]) => toPascal(tag))
        .filter((name) => /^B[A-Z]/.test(name) || DOCS.includes(name))
    return [...new Set(used)].filter((name) => !new RegExp(`\\b${name}\\b`).test(script))
}

describe('components of the pages', () => {
    it('finds a component without an import', () => {
        const script = "<script setup>import { BField } from 'buefy'</script>"
        expect(findUnknown(`<template>\n<b-field/><b-input />\n</template>${script}`)).toEqual([
            'BInput',
        ])
        expect(findUnknown(`<template>\n<Example>a</Example>\n</template>`)).toEqual(['Example'])
    })

    // The code of the lessons and the StackBlitz projects run in an app with all of Buefy
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(
        (file) =>
            /\.vue$/.test(file) &&
            !/\/(stackblitz|project)\/|\/lessons\/.*(?<!\/Text\.vue)$/.test(file),
    )
    it('are imported where they are used', () => {
        const unknown = files.flatMap((file) =>
            findUnknown(readFileSync(`src/${file}`, 'utf8')).map((name) => `${file}: ${name}`),
        )
        expect(files.length).toBeGreaterThan(300)
        expect(unknown).toEqual([])
    })

    it('have what $buefy offers', () => {
        const app = createApp({})
        installBuefy(app)
        expect(Object.keys(app.config.globalProperties.$buefy).sort()).toEqual([
            'config',
            'dialog',
            'loading',
            'modal',
            'notification',
            'snackbar',
            'toast',
        ])
    })
})
