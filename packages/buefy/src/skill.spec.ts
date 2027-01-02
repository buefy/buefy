/* eslint-disable vue/one-component-per-file */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createApp, defineComponent, h } from 'vue'
import type { App } from 'vue'
import ts from 'typescript'
import { afterEach, describe, expect, it } from 'vitest'

import * as buefy from './index'
import { part } from '../test-adapters/parts'

// Runs the examples of SKILL.md that open components from code, as AI agents
// copy them
const skill = readFileSync(join(import.meta.dirname, '../../../SKILL.md'), 'utf8')

const examples = [...skill.matchAll(/^( *)```typescript\n([\s\S]*?)^ *```/gm)].map(
    ([, indent, code]) => code.replace(new RegExp(`^${indent}`, 'gm'), ''),
)

const selectors = {
    Toast: '.toast',
    Snackbar: '.snackbar',
    Dialog: '.dialog',
    Loading: '.loading-overlay',
    Modal: part('modal'),
    Notification: '.notification',
}
type Name = keyof typeof selectors
const names = Object.keys(selectors) as Name[]

const composable = new RegExp(`= use(${names.join('|')})\\(\\)`)
const setupExamples = examples
    .filter((code) => composable.test(code))
    .map((code) => ({ name: composable.exec(code)![1] as Name, code }))

// stands in for the component that the modal example imports
const EditUser = defineComponent({
    props: { userId: Number },
    emits: ['close'],
    render() {
        return h('button', { class: 'edit-user', onClick: () => this.$emit('close') })
    },
})

function run(
    code: string,
    { self, ...globals }: { self?: unknown; app?: App; later?: object } = {},
) {
    const js = ts
        .transpile(code, {
            target: ts.ScriptTarget.ESNext,
            module: ts.ModuleKind.ESNext,
            verbatimModuleSyntax: true,
        })
        .replace(/^import (\{.*\}) from 'buefy';?$/gm, 'const $1 = buefy;')
        .replace(/^import EditUser from .*$/m, '')
    const scope = {
        buefy,
        EditUser,
        deleteItem: () => {},
        restoreItem: () => {},
        deleteRecord: () => {},
        ...globals,
    }
    new Function(...Object.keys(scope), js).apply(self, Object.values(scope))
}

const apps: App[] = []

function mountApp(options: { setup?: () => void; mounted?: () => void }) {
    const app = createApp({ ...options, render: () => h('div') })
    // Vue would only log an error in a hook
    app.config.errorHandler = (error) => {
        throw error
    }
    app.use(buefy.default)
    app.mount(document.createElement('div'))
    apps.push(app)
}

const isOpen = (name: Name) => document.querySelector(selectors[name]) !== null

describe('SKILL.md', () => {
    afterEach(() => {
        apps.splice(0).forEach((app) => app.unmount())
        document.body.innerHTML = ''
    })

    it('has an example with the composable of each component', () => {
        expect(new Set(setupExamples.map(({ name }) => name))).toEqual(new Set(names))
    })

    it('does not call methods on the programmatic classes', () => {
        for (const code of examples) {
            expect(code).not.toMatch(/Programmatic as |(?<!Config)Programmatic\.\w+\(/)
        }
    })

    it.each(setupExamples)('opens a $name in setup: $code', async ({ name, code }) => {
        // keep the loading overlay open, and call the function of the delete example
        const call = code.includes('function confirmDelete') ? '\nconfirmDelete(1)' : ''
        mountApp({ setup: () => run(code.replace('loader.close()', '') + call) })
        await expect.poll(() => isOpen(name)).toBe(true)
    })

    it('closes the loading overlay', async () => {
        const { code } = setupExamples.find(({ name }) => name === 'Loading')!
        const later = { close: () => {} }
        mountApp({
            setup: () =>
                run(code.replace('loader.close()', 'later.close = () => loader.close()'), {
                    later,
                }),
        })
        await expect.poll(() => isOpen('Loading')).toBe(true)
        later.close()
        await expect.poll(() => isOpen('Loading')).toBe(false)
    })

    it('closes the modal when its component emits close', async () => {
        const { code } = setupExamples.find(({ name }) => name === 'Modal')!
        mountApp({ setup: () => run(code) })
        await expect.poll(() => isOpen('Modal')).toBe(true)
        document.querySelector<HTMLElement>('.edit-user')!.click()
        await expect.poll(() => document.querySelector('.edit-user')).toBeNull()
    })

    it('opens a toast with the Options API and outside components', async () => {
        const options = examples.find((code) => /^this\.\$buefy\.toast/m.test(code))!
        mountApp({
            mounted() {
                run(options, { self: this })
            },
        })
        await expect.poll(() => isOpen('Toast')).toBe(true)
        document.body.innerHTML = ''

        const outside = examples.find((code) => code.includes('new ToastProgrammatic(app)\n'))!
        run(outside, { app: createApp({}) })
        await expect.poll(() => isOpen('Toast')).toBe(true)
    })

    // the comments below the example of each component
    it.each(names)('opens a %s with the other two forms', async (name) => {
        const params = name === 'Modal' ? '{ component: EditUser }' : "{ message: 'Hello' }"
        const comment = (label: string, start: string) => {
            const line = skill.split('\n').find((l) => l.startsWith(`// ${label}: ${start}`))!
            return line.slice(`// ${label}: `.length).replace('{ ... }', params)
        }

        const options = comment('Options API', `this.$buefy.${name.toLowerCase()}.`)
        mountApp({
            mounted() {
                run(options, { self: this })
            },
        })
        await expect.poll(() => isOpen(name)).toBe(true)
        document.body.innerHTML = ''

        const outside = comment('Outside components', `new ${name}Programmatic(app).`)
        run(`import { ${name}Programmatic } from 'buefy'\n${outside}`, { app: createApp({}) })
        await expect.poll(() => isOpen(name)).toBe(true)
    })
})
