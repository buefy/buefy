import { version as vueVersion } from 'vue'
import * as sfcCompiler from 'vue/compiler-sfc'
import { compileFile, File } from '@vue/repl/core'
import type { Store } from '@vue/repl/core'

import { addGuards } from './loopGuard'
import type { GuardedCode } from './loopGuard'
import { findImport, findLine } from './problems'
import type { Problem } from './problems'
import { isLocalImport, MAIN_FILE, resolveImport } from './project'
import type { Project } from './project'

/** Modules that the preview can import. */
const MODULES = ['vue', 'buefy']
/** What reading about Vue makes a reader try, and what 3.4.13 lacks. */
const NEEDS_VUE_3_5 = ['useTemplateRef', 'useId', 'onWatcherCleanup']

/** A file as the preview gets it. */
export interface CompiledModule {
    path: string
    /** Where a number is, the address of that module goes. It is always an earlier one. */
    parts: (string | number)[]
}

export interface CompiledCode {
    /** In the order in which they can start. The last one is the app. */
    modules: CompiledModule[]
    css: string
    places: GuardedCode['places']
    /** The first line of each tag in the template of each `.vue` file. */
    tags: Record<string, Record<string, number>>
    /** The names that each file takes from the packages. */
    packageImports: { file: string; module: string; names: string[] }[]
}

export type CompileResult = { code: CompiledCode } | { problems: Problem[] }

interface CompiledFile extends GuardedCode {
    css: string
    tags: Record<string, number>
}
type FileResult = CompiledFile | { problems: Problem[] }

type CompileError = Error & {
    /** Of Vue, or of Babel. */
    loc?: { start?: { line: number }; line?: number }
    line?: number
}

/**
 * Turns an error of one of the compilers into one sentence and a line. Their messages have
 * prefixes and an excerpt of the code, which the editor shows better.
 */
function toProblem(error: string | CompileError, lineOffset = 0): Problem {
    const text = typeof error === 'string' ? error : error.message
    const [summary] = text
        .replace(/^\[@?vue\/compiler-sfc\]\s*/, '')
        .replace(/^.*?\.(vue|css):\d+:\d+:\s*/, '')
        // Of Sucrase, which removes the types
        .replace(/^Error transforming \S+: /, '')
        .split('\n')
    // `12 |  const a =` above the line with `^^^`
    const excerpt = /^(\d+)\s*\|.*\n\s*\|[ \t]*\^/m.exec(text)
    let line = excerpt ? Number(excerpt[1]) : undefined
    if (typeof error !== 'string' && !line) {
        line = error.loc?.start?.line ?? error.loc?.line
        if (!line && error.line) line = error.line + lineOffset
    }
    const position = /\((\d+):\d+\)$/.exec(summary)
    if (!line && position) line = Number(position[1])
    return {
        kind: 'compile',
        message: summary.replace(/\s*\(\d+:\d+\)$/, ''),
        line,
    }
}

const failed = (message: string): FileResult => ({ problems: [{ kind: 'compile', message }] })

/**
 * Two functions of one name are an error. `@vue/repl` compiles the script and the template of a
 * component without `setup` one after the other, and both bring the same functions for `??` and
 * `?.` along. The second ones get another name, and nothing calls them.
 */
function withoutTwins(js: string): string {
    const names = new Set<string>()
    return js.replace(
        /function (_(?:asyncN|n)ullishCoalesce|_(?:asyncO|o)ptionalChain(?:Delete)?)\(/g,
        (text, name: string) => {
            if (names.has(name)) return `function ${name}Twin(`
            names.add(name)
            return text
        },
    )
}

/** What is in the blocks of a `.vue` file that the preview can't do, or `null`. */
function findUnsupported(source: string, filename: string): string | null {
    const { descriptor } = sfcCompiler.parse(source, { filename })
    const { script, scriptSetup, template, styles } = descriptor
    // Only JSX needs Babel, which is larger than all the rest. The build leaves it out.
    if ([script, scriptSetup].some((block) => /x$/.test(block?.lang ?? ''))) {
        return 'JSX does not work here. Use a <template>.'
    }
    if ([script, scriptSetup, template, ...styles].some((block) => block?.src)) {
        return 'A block with “src” does not work here. Import the file in the script.'
    }
    return null
}

/** See `tags` of {@link CompiledCode}. */
function findTags(source: string, filename: string): Record<string, number> {
    interface Node {
        tag?: string
        loc: { start: { line: number } }
        children?: unknown
    }
    const { template } = sfcCompiler.parse(source, { filename }).descriptor
    const lines = new Map<string, number>()
    // A list, because a template can be nested deeper than functions can call each other
    const nodes = [template?.ast] as (Node | undefined)[]
    for (let node; (node = nodes.pop());) {
        const { tag, loc, children } = node
        if (tag) lines.set(tag, Math.min(lines.get(tag) ?? Infinity, loc.start.line))
        // The other kinds of nodes have none, or an expression
        if (Array.isArray(children)) for (const child of children as Node[]) nodes.push(child)
    }
    return Object.fromEntries(lines)
}

/**
 * Whether a `.vue` file ends in the name of a tag, such as `<templ`, after its last block.
 *
 * @remarks
 * The parser of Vue has an error for this everywhere but between the blocks, where it drops the
 * tag without a word. Inside of a block it is left to Vue, so this is only for a file that Vue
 * finds nothing wrong with.
 */
function endsInTagName(source: string, filename: string): boolean {
    return (
        /<[a-z][^\s<>/]*$/i.test(source) && !sfcCompiler.parse(source, { filename }).errors.length
    )
}

/**
 * Compiles one file, without a look at the others.
 *
 * @remarks
 * Uses `compileFile()` of `@vue/repl` with a small store of our own. The store that comes with
 * it can load compilers from a CDN, and reads links without a limit on their size.
 */
async function compileText(path: string, source: string): Promise<FileResult> {
    const isVue = path.endsWith('.vue')
    if (isVue && !source.trim()) return failed('The file is empty.')
    const unsupported = isVue && findUnsupported(source, path)
    if (unsupported) return failed(unsupported)
    if (isVue && endsInTagName(source, path)) {
        // The words of Vue, which `explain()` knows
        const message = 'Unexpected EOF in tag.'
        return { problems: [{ kind: 'compile', message, line: source.split('\n').length }] }
    }

    // The original errors. `compileFile()` returns some of them as the text of their stack,
    // which has no message in Firefox.
    const thrown: Problem[] = []
    const styleProblems: Problem[] = []
    async function compileStyle(...args: Parameters<typeof sfcCompiler.compileStyleAsync>) {
        const result = await sfcCompiler.compileStyleAsync(...args)
        const before = source.slice(0, source.indexOf(args[0].source))
        const offset = before.split('\n').length - 1
        styleProblems.push(...result.errors.map((error) => toProblem(error, offset)))
        const [imported] = /@import\s+(?:url\()?["']?[^"');]+/.exec(args[0].source) ?? []
        if (imported) {
            styleProblems.push({
                kind: 'compile',
                message: '@import does not work here. Import the file in a script.',
                line: findLine(source, imported),
            })
        }
        return result
    }
    const store = {
        compiler: {
            ...sfcCompiler,
            compileScript(...args: Parameters<typeof sfcCompiler.compileScript>) {
                try {
                    return sfcCompiler.compileScript(...args)
                } catch (error) {
                    thrown.push(toProblem(error as CompileError))
                    throw error
                }
            },
            compileStyleAsync: compileStyle,
        },
        // Vue evaluates constant expressions of large static parts with `new Function`, and its
        // check of what is constant has gaps. That would run the code of a link right here.
        sfcOptions: { template: { compilerOptions: { hoistStatic: false } } },
        errors: [],
    } as unknown as Store

    const file = new File(path, source)
    let errors: (string | Error)[]
    try {
        errors = await compileFile(store, file)
        if (path.endsWith('.css')) await compileStyle({ source, filename: path, id: '' })
    } catch (error) {
        errors = [error as Error]
    }
    if (errors.length) {
        return { problems: thrown.length ? [thrown[0]] : errors.map((error) => toProblem(error)) }
    }
    if (styleProblems.length) return { problems: styleProblems }

    const { js, css } = file.compiled
    try {
        return {
            ...addGuards(withoutTwins(js), path),
            // Without styles `compileFile()` says so in a comment
            css: css.startsWith('/* No <style>') ? '' : css,
            tags: isVue ? findTags(source, path) : {},
        }
    } catch (error) {
        // Nobody has parsed a `.js` file before
        return { problems: [toProblem(error as CompileError)] }
    }
}

/** What is wrong with an import from a package. */
function checkPackage(source: string, module: string, names: string[]): Omit<Problem, 'kind'>[] {
    if (!MODULES.includes(module)) {
        const message = `Can’t import "${module}". The result only has "vue" and "buefy".`
        return [{ message, line: findImport(source, module) }]
    }
    if (module !== 'vue') return []
    return names
        .filter((name) => NEEDS_VUE_3_5.includes(name))
        .map((name) => ({
            message: `${name} needs Vue 3.5. The result runs Vue ${vueVersion}, the oldest version Buefy is built for.`,
            line: source.split('\n').findIndex((text) => text.includes(name)) + 1 || undefined,
        }))
}

/**
 * Returns a function that compiles a project to modules and a stylesheet, without a server. The
 * function remembers its results, so the next call only compiles the files that have changed.
 */
export function createCompiler(): (files: Project) => Promise<CompileResult> {
    let known = new Map<string, { source: string; result: FileResult }>()

    return async (files) => {
        const before = known
        const now: typeof known = new Map()
        const problems: Problem[] = []
        const modules: CompiledModule[] = []
        const compiled = new Map<string, CompiledFile>()
        const exportsOf = new Map<string, Set<string>>()
        const css: string[] = []
        const places: CompiledCode['places'] = {}
        const tags: CompiledCode['tags'] = {}
        const packageImports: CompiledCode['packageImports'] = []
        const add = (file: string, problem: Omit<Problem, 'kind' | 'file'>) =>
            problems.push({ kind: 'compile', file, ...problem })

        /**
         * The names of a file after those of all that it imports. Each file is looked at once,
         * because a few that pass on each other several times have millions of ways.
         */
        function addExports(path: string, { exports, imports }: CompiledFile) {
            const all = new Set(exports)
            for (const { module, isAll } of imports) {
                if (!isAll || !isLocalImport(module)) continue
                const target = resolveImport(files, path, module)
                // It is missing when it has a problem of its own
                const passedOn = 'path' in target ? exportsOf.get(target.path) : undefined
                passedOn?.forEach((name) => name !== 'default' && all.add(name))
            }
            exportsOf.set(path, all)
        }

        function checkNames(from: string, module: string, path: string, names: string[]) {
            // Only the running code knows the names of a package
            const passesOnPackage = compiled
                .get(path)!
                .imports.some((passed) => passed.isAll && !isLocalImport(passed.module))
            if (passesOnPackage) return
            const exported = exportsOf.get(path)!
            const line = findImport(files[from], module)
            for (const name of names) {
                if (exported.has(name)) continue
                const what = name === 'default' ? 'no default export' : `no export “${name}”`
                const list = exported.size ? `It has: ${[...exported].join(', ')}.` : 'It has none.'
                add(from, { message: `“${module}” has ${what}. ${list}`, line })
            }
        }

        /** Adds the file after all that it imports. Returns its index, or -1 with a problem. */
        async function visit(path: string, parents: string[]): Promise<number> {
            if (now.has(path)) return modules.findIndex((module) => module.path === path)

            const source = files[path]
            const last = before.get(path)
            const result = last?.source === source ? last.result : await compileText(path, source)
            now.set(path, { source, result })
            if ('problems' in result) {
                problems.push(...result.problems.map((problem) => ({ ...problem, file: path })))
                return -1
            }

            const chain = [...parents, path]
            const targets: (string | number)[] = []
            for (const { module, names } of result.imports) {
                if (!isLocalImport(module)) {
                    checkPackage(source, module, names).forEach((problem) => add(path, problem))
                    packageImports.push({ file: path, module, names })
                    targets.push(JSON.stringify(module))
                    continue
                }
                const target = resolveImport(files, path, module)
                const line = findImport(source, module)
                if ('error' in target) {
                    add(path, { message: target.error, line })
                    continue
                }
                const start = chain.indexOf(target.path)
                if (start >= 0) {
                    const circle = [...chain.slice(start), target.path]
                        .map((file) => file.slice(file.lastIndexOf('/') + 1))
                        .join(' → ')
                    const message = `These files import each other, which does not work here: ${circle}. Move what both need into another file.`
                    add(path, { message, line })
                    continue
                }
                targets.push(await visit(target.path, chain))
                if (compiled.has(target.path)) checkNames(path, module, target.path, names)
            }
            compiled.set(path, result)
            addExports(path, result)
            Object.assign(places, result.places)
            tags[path] = result.tags
            if (result.css) css.push(result.css)
            const parts = result.parts.map((part) =>
                typeof part === 'number' ? targets[part] : part,
            )
            return modules.push({ path, parts }) - 1
        }

        await visit(MAIN_FILE, [])
        known = now
        if (problems.length) return { problems }
        return { code: { modules, css: css.join('\n'), places, tags, packageImports } }
    }
}
