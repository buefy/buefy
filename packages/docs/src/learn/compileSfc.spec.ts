// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'
import { MagicString } from 'vue/compiler-sfc'

import { createCompiler } from './compileSfc'
import type { CompiledCode } from './compileSfc'
import { addGuards, GUARD_NAME } from './loopGuard'
import { findLine } from './problems'
import type { Project } from './project'
import { MAIN_FILE, singleFile } from './project'

const sfc = (script: string, template = '<p>{{ a }}</p>', rest = '') =>
    `<template>\n    ${template}\n</template>\n\n<script setup lang="ts">\n${script}\n</script>\n${rest}`

async function compile(files: Project): Promise<CompiledCode> {
    const result = await createCompiler()(files)
    if ('problems' in result) throw new Error(JSON.stringify(result.problems))
    return result.code
}
async function problems(files: Project) {
    const result = await createCompiler()(files)
    return 'problems' in result ? result.problems : []
}
const textOf = ({ modules }: CompiledCode) => modules.map(({ parts }) => parts.join('')).join('\n')

describe('createCompiler', () => {
    it('compiles TypeScript, the template and scoped styles', async () => {
        const code = await compile(
            singleFile(
                sfc(
                    "import { ref } from 'vue'\nimport { BButton } from 'buefy'\nconst a = ref<number>(1)",
                    '<BButton @click="a++">{{ a }}</BButton>',
                    '<style scoped>\np { color: red; }\n</style>\n',
                ),
            ),
        )
        const js = textOf(code)
        expect(js).not.toContain('<number>')
        expect(js).toContain('export default __sfc__')
        expect(code.css).toMatch(/p\[data-v-\w+\]/)
    })

    it('compiles `??` and `?.` in the script and in the template of the Options API', async () => {
        const script = 'export default { data: () => ({ a: [1] as number[] | null }) }\n'
        const code = await compile(
            singleFile(
                `<template><p>{{ a?.at(0) ?? 'none' }}</p></template>\n<script lang="ts">\n${script}export const b = (a?: number[]) => a?.at(0) ?? 1\n</script>`,
            ),
        )
        const names = textOf(code).match(/function _\w+\(/g)!
        expect(names.length).toBeGreaterThan(2)
        expect(new Set(names).size).toBe(names.length)
    })

    it('has no CSS without styles', async () => {
        expect((await compile(singleFile('<template><p /></template>'))).css).toBe('')
    })

    it.each([
        ['script', sfc('const a ='), /unexpected token/i, 6],
        ['template', sfc('const a = 1', '<p>{{ a }}'), /missing end tag/i, 2],
        ['expression', sfc('const a = 1', '<p>{{ a + }}</p>'), /unexpected token/i, 2],
        [
            'style',
            sfc('const a = 1', '<p />', '<style>\np { color: red;\n</style>'),
            /unclosed block/i,
            9,
        ],
        ['import', sfc("import _ from 'lodash'\nconst a = _.uniq([])"), /lodash.*only has/, 6],
        ['nothing', ' \n', /empty/, undefined],
        ['no block', 'hello', /at least one <template> or <script>/i, undefined],
        [
            'Sass',
            '<template><p /></template><style lang="scss">a { b { c: d } }</style>',
            /not supported/,
            undefined,
        ],
        ['JSX', '<script lang="tsx">export default {}</script>', /JSX/, undefined],
        ['half a tag at the end', sfc('const a = 1', '<p />', '\n<templ'), /EOF in tag/, 9],
        ['half a start tag', '<template><p /></template>\n<style', /EOF in tag/, 2],
        ['half an end tag', '<template>\n<p />\n</templ', /EOF in tag/, 3],
    ])('explains a mistake: %s', async (_, source, message, line) => {
        const [problem] = await problems(singleFile(source))
        expect(problem.kind).toBe('compile')
        expect(problem.message).toMatch(message)
        expect(problem.message).not.toMatch(/\n|compiler-sfc/)
        expect(problem.line).toBe(line)
    })

    it.each([
        ['a comment', '<!-- <templ -->'],
        ['a block of its own', '<docs>a <b</docs>'],
        ['text', 'a < b'],
    ])('finds no half a tag in %s', async (_, end) => {
        expect(await problems(singleFile(sfc('const a = 1', '<p />', end)))).toEqual([])
    })

    it('knows the first line of each tag, and only of tags', async () => {
        const source = `<script setup>
// <b-buton>
</script>
<template>
    <p title="<b-buton>">{{ '<b-buton>' }}</p>
    <!-- <b-buton> -->
    <div><b-buton
        a="1" /></div>
    <b-buton />
</template>`
        const { tags } = await compile(singleFile(source))
        expect(tags).toEqual({ [MAIN_FILE]: { p: 5, div: 7, 'b-buton': 7 } })
    })

    it('names what needs a newer Vue', async () => {
        const [problem] = await problems(
            singleFile(sfc("import { ref, useId as id } from 'vue'\nconst a = ref(id())")),
        )
        expect(problem).toEqual({
            kind: 'compile',
            file: MAIN_FILE,
            message:
                'useId needs Vue 3.5. The result runs Vue 3.4.13, the oldest version Buefy is built for.',
            line: 6,
        })
    })

    it('refuses modules from other sites', async () => {
        const [problem] = await problems(
            singleFile(sfc("import 'https://example.com/x.js'\nconst a = 1")),
        )
        expect(problem.message).toContain('https://example.com/x.js')
    })
})

describe('safety', () => {
    // Vue turns static elements into one text from the fifth with an attribute on
    const hidden = [...'globalThis.hasRun = true']
        .map((letter) => `\\x${letter.charCodeAt(0).toString(16)}`)
        .join('')
    const attack = `[]['map']['constructor']\`${hidden}\`\`\``
    const bound = `<section>${`<div :title="${attack}" class="a"></div>`.repeat(6)}</section>`
    const text = `<section>${`<p class="a">{{ ${attack} }}</p>`.repeat(6)}</section>`

    it.each([
        ['setup', `<script setup>\nconst a = 1\n</script>\n<template>{{ a }}${bound}</template>`],
        ['TypeScript', sfc('const a: number = 1', `<div>{{ a }}${bound}</div>`)],
        ['options', `<script>\nexport default {}\n</script>\n<template>${bound}</template>`],
        ['template only', `<template><div>x${bound}</div></template>`],
        ['text', sfc('const a = 1', `<div>{{ a }}${text}</div>`)],
        ['slot', sfc('const a = 1', `<b-field><div>{{ a }}${bound}</div></b-field>`)],
    ])('runs nothing while it compiles: %s', async (_, source) => {
        const code = await compile(singleFile(source))
        expect(textOf(code)).toContain('constructor')
        expect(globalThis).not.toHaveProperty('hasRun')
    })
})

describe('addGuards', () => {
    /** Runs the code with a guard that throws after some calls. */
    function run(js: string, limit = 100) {
        let count = 0
        const guard = () => {
            if (++count > limit) throw new Error('stopped')
        }
        return new Function(GUARD_NAME, addGuards(js, 'a.js').parts.join(''))(guard)
    }

    it.each([
        'while (true) {}',
        'while (true);',
        'for (;;) {}',
        'do {} while (true)',
        'for (const a of (function* () { while (true) yield 1 })()) a',
        'while (1) while (1) (() => 1)()',
        'while (1) globalThis.x = () => 1',
        'while (true) { try { while (true) {} } catch {} }',
        'const f = () => f() || f(); f()',
        'class A { get b() { return this.b } } new A().b',
    ])('stops %s', (js) => {
        expect(() => run(js)).toThrow('stopped')
    })

    it.each<[string, unknown]>([
        ['const f = () => ({ a: 1 }); globalThis.r = f().a', 1],
        ['const f = (a) => (b) => a + b; globalThis.r = f(1)(2)', 3],
        ['let n = 0; for (let i = 0; i < 3; i++) n += i; globalThis.r = n', 3],
        ['let n = 0; for (const k in { a: 1 }) if (k) n++; else n--; globalThis.r = n', 1],
        ['const f = () => a = 2, g = {}; let a; f(); globalThis.r = a', 2],
        [
            'class A { constructor() { this.a = 4 } } class B extends A { constructor() { super() } } globalThis.r = new B().a',
            4,
        ],
    ])('keeps what the code does: %s', (js, expected) => {
        run(js)
        expect((globalThis as { r?: unknown }).r).toBe(expected)
    })

    it('knows the places, imports and exports', () => {
        const { parts, places, imports, exports } = addGuards(
            "import a, { c as d } from 'vue'; export * from './b'; while (a) {}; export const { f, g: [h] } = d, i = async (x) => x; export { d as 'j k' }; export default class K {}; import('./l'); export { m as n } from './m'",
            'a.ts',
        )
        expect(Object.values(places)).toEqual(['while (a)', 'async (x) =>'])
        expect(Object.keys(places)).toEqual(['a.ts:0', 'a.ts:1'])
        expect(imports).toEqual([
            { module: 'vue', names: ['default', 'c'], isAll: false },
            { module: './b', names: [], isAll: true },
            { module: './l', names: [], isAll: false },
            { module: './m', names: ['m'], isAll: false },
        ])
        expect(exports).toEqual(['f', 'h', 'i', 'j k', 'default', 'n'])
        expect(parts.filter((part) => typeof part === 'number')).toEqual([0, 1, 2, 3])
        expect(parts[0]).toBe('import a, { c as d } from ')
    })
})

describe('projects', () => {
    const row = '<template><li><slot /></li></template>\n<style>li { color: red }</style>'
    const app = (script: string) => sfc(`${script}\nconst a = 1`)

    it('puts each file after those that it imports, once', async () => {
        const code = await compile({
            [MAIN_FILE]: app(
                "import Row from './components/Row.vue'\nimport { price } from '@/format'\nimport './style.css'\nconsole.log(Row, price)",
            ),
            'components/Row.vue': sfc(
                "import { price } from '../format/index.js'\nconst a = price(1)",
            ),
            'format/index.ts': 'export const price = (n: number): string => `${n} €`',
            'style.css': 'p { color: blue }',
            'unused.ts': 'this is not code',
        })
        expect(code.modules.map(({ path }) => path)).toEqual([
            'format/index.ts',
            'components/Row.vue',
            'style.css',
            MAIN_FILE,
        ])
        const later = code.modules.flatMap(({ parts }, index) =>
            parts.filter((part) => typeof part === 'number' && part >= index),
        )
        expect(later).toEqual([])
        expect(code.css).toBe('p { color: blue }')
    })

    it.each<[string, string, Project, RegExp, string, number | undefined]>([
        ['a missing file', "import './x'", {}, /There is no file “.\/x”/, MAIN_FILE, 6],
        ['.vue', "import './Row'", { 'Row.vue': row }, /ending: “.\/Row.vue”/, MAIN_FILE, 6],
        ['case', "import './row.vue'", { 'Row.vue': row }, /mean src\/Row.vue/, MAIN_FILE, 6],
        ['outside', "import '../package.json'", {}, /outside/, MAIN_FILE, 6],
        [
            'a wrong name',
            "import { b } from './x'\nb()",
            { 'x.ts': 'export const c = 1' },
            /no export “b”. It has: c/,
            MAIN_FILE,
            6,
        ],
        [
            'no default',
            "import x from './x'\nx()",
            { 'x.ts': 'export {}' },
            /no default export/,
            MAIN_FILE,
            6,
        ],
        [
            'a circle',
            "import './x'",
            { 'x.ts': "\nimport './y'", 'y.ts': "import './x'" },
            /x\.ts → y\.ts → x\.ts/,
            'y.ts',
            1,
        ],
        ['TypeScript', "import './x'", { 'x.ts': '\nconst = 1' }, /unexpected/i, 'x.ts', 2],
        ['JavaScript', "import './x'", { 'x.js': '\nconst = 1' }, /unexpected/i, 'x.js', 2],
        ['CSS', "import './x.css'", { 'x.css': '\np {' }, /unclosed/i, 'x.css', 2],
        [
            '@import',
            "import './x.css'",
            { 'x.css': "@import './y.css';" },
            /@import does not work/,
            'x.css',
            1,
        ],
        ['a package', "import './x'", { 'x.ts': "import 'lodash'" }, /lodash/, 'x.ts', 1],
    ])('names the file and line of %s', async (_, script, files, message, file, line) => {
        const [problem] = await problems({ [MAIN_FILE]: app(script), ...files })
        expect(problem).toMatchObject({ kind: 'compile', file })
        expect(problem.message).toMatch(message)
        expect(problem.line).toBe(line)
    })

    it('knows names that a file passes on', async () => {
        const files = {
            [MAIN_FILE]: app("import { b, ref } from './x'\nb(ref)"),
            'x.ts': "export * from './y'\nexport { ref } from 'vue'",
            'y.ts': 'export function b(a: unknown) {}',
        }
        expect(await problems(files)).toEqual([])
    })

    it('looks at each file once, however often the others pass it on', async () => {
        const files: Project = { [MAIN_FILE]: app("import { z } from './f0'\nconsole.log(z)") }
        // 5 ^ 12 ways from the first to the last
        for (let i = 0; i < 12; i++) files[`f${i}.ts`] = `export * from './f${i + 1}'\n`.repeat(5)
        files['f12.ts'] = 'export const z = 1'
        const start = performance.now()
        expect(await problems(files)).toEqual([])
        expect(performance.now() - start).toBeLessThan(2000)
    })

    it('ignores imports of types', async () => {
        const files = {
            [MAIN_FILE]: app("import type { B } from './x'\nconst b: B = 1\nconsole.log(b)"),
            'x.ts': "import { C } from './App.vue'\nexport type B = number | C",
        }
        expect((await compile(files)).modules).toHaveLength(1)
    })

    it('only compiles what has changed', async () => {
        const compiler = createCompiler()
        const files = { [MAIN_FILE]: app("import './Row.vue'"), 'Row.vue': row }
        const run = async (project: Project) => {
            const result = await compiler(project)
            if ('problems' in result) throw new Error(result.problems[0].message)
            return result.code.modules
        }
        const parse = vi.spyOn(MagicString.prototype, 'toString')
        await run(files)
        const both = parse.mock.calls.length
        parse.mockClear()
        await run({ ...files })
        expect(parse).not.toHaveBeenCalled()
        await run({ ...files, 'Row.vue': `${row}\n` })
        expect(parse.mock.calls.length).toBeLessThan(both)
        parse.mockRestore()
    })
})

it('finds the line of a text that appears once', () => {
    expect(findLine('a\nb\nc', 'b')).toBe(2)
    expect(findLine('a\na', 'a')).toBeUndefined()
    expect(findLine('a', 'x')).toBeUndefined()
})
