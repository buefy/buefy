import { readdirSync, readFileSync } from 'node:fs'
import { createApp } from 'vue'
import { babelParse, compileScript, compileTemplate, parse, walk } from 'vue/compiler-sfc'
import type { Node } from '@babel/types'
import { describe, expect, it } from 'vitest'

import { installBuefy } from './installBuefy'

const toKebab = (name: string) => name.replace(/\B([A-Z])/g, '-$1').toLowerCase()

/** The router registers these for all. */
const GLOBAL = ['router-link', 'router-view']

/** Names in the `components` option. */
function registeredIn(code: string): string[] {
    const names: string[] = []
    walk(babelParse(code, { sourceType: 'module', plugins: ['typescript'] }), {
        enter(node: Node, parent: Node | undefined) {
            // Not that of an object in `data()`, which has no `defineComponent()` around it
            if (node.type !== 'ObjectExpression') return
            const isComponent =
                parent?.type === 'ExportDefaultDeclaration' ||
                (parent?.type === 'CallExpression' &&
                    parent.callee.type === 'Identifier' &&
                    parent.callee.name === 'defineComponent')
            if (!isComponent) return
            for (const option of node.properties) {
                if (option.type !== 'ObjectProperty' || option.key.type !== 'Identifier') continue
                if (option.key.name === 'name' && option.value.type === 'StringLiteral') {
                    names.push(option.value.value) // it can use itself
                }
                if (option.key.name !== 'components') continue
                const { value } = option
                const object = value.type === 'TSAsExpression' ? value.expression : value
                if (object.type !== 'ObjectExpression') continue
                for (const entry of object.properties) {
                    if (entry.type !== 'ObjectProperty') continue
                    if (entry.key.type === 'Identifier') names.push(entry.key.name)
                    if (entry.key.type === 'StringLiteral') names.push(entry.key.value)
                }
            }
        },
    })
    return names
}

/** Components in the template of a file that Vue wouldn't find. */
function findUnknown(source: string): string[] {
    const { descriptor } = parse(source, { sourceMap: false })
    const { template, script, scriptSetup } = descriptor
    if (!template) return []
    const bindingMetadata = scriptSetup
        ? compileScript(descriptor, { id: 'x' }).bindings
        : undefined
    const { code } = compileTemplate({
        source: template.content,
        filename: 'x.vue',
        id: 'x',
        compilerOptions: { bindingMetadata },
    })
    // The compiler asks for those that `<script setup>` doesn't have
    const asked = [...code.matchAll(/_resolveComponent\("([^"]+)"/g)].map(([, name]) => name)
    const registered = script ? registeredIn(script.content).map(toKebab) : []
    return asked.filter((name) => ![...GLOBAL, ...registered].includes(toKebab(name)))
}

describe('components of the pages', () => {
    it('finds a component that is not imported', () => {
        const script = "<script setup>import { BField } from 'buefy'</script>"
        expect(findUnknown(`<template><b-field/><b-input /></template>${script}`)).toEqual([
            'b-input',
        ])
        expect(findUnknown('<template><Example>a</Example></template>')).toEqual(['Example'])
    })

    it('finds a component that is imported but not registered', () => {
        const file = (components: string) =>
            `<template><b-field><b-icon /></b-field></template>
            <script lang="ts">
            import { BField, BIcon } from 'buefy'
            export default defineComponent({ components: { ${components} } })
            </script>`
        expect(findUnknown(file('BIcon'))).toEqual(['b-field'])
        expect(findUnknown(file('BField, BIcon'))).toEqual([])
    })

    // The code of the lessons and the StackBlitz projects run in an app with all of Buefy
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
        .map((file) => file.replace(/\\/g, '/')) // Windows
        .filter(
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
