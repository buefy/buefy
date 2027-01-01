/**
 * Runs the lessons of a track as the live preview does: compiled from their text, because an
 * import would hide what only the site's build can do. Each track has a spec file of its own, so
 * that Vitest runs them side by side.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, RouterLinkStub } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { compileScript, compileTemplate, parse, rewriteDefault } from 'vue/compiler-sfc'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'
import * as vue from 'vue'
import type { Component } from 'vue'
import * as buefy from 'buefy'

import learn from '@/data/learn.json'
import { routes } from '@/learn/docs'
import { LearnCheck } from '@/learn/checks'

import { readSteps, unformatted } from './steps'
import type { Steps } from './steps'

/**
 * Does what a `LearnCheck` says and expects what it promises.
 *
 * @param page - The lesson, just opened.
 * @param edit - Opens the lesson again with a change in a file, for checks that ask for one.
 */
export type Check = (
    page: VueWrapper,
    edit: (change: (code: string) => string, path?: string) => VueWrapper,
) => Promise<void>

interface Options {
    isOldApp?: boolean
    examples?: Record<string, number>
}

/** The texts of the files of an app, by their paths in the folder `src`. */
export type Project = Record<string, string>

const code = import.meta.glob<string>(['./*/*/**/*.{vue,ts,js,css}', '!./*/*/Text.vue'], {
    query: '?raw',
    import: 'default',
    eager: true,
})
const texts = import.meta.glob<Component>('./*/*/Text.vue', { import: 'default' })

/** `<track>/<nn-name>` of every folder with any file of a lesson, in the order of the lessons. */
export const lessons = [
    ...new Set(
        [...Object.keys(code), ...Object.keys(texts)].map((file) =>
            file.split('/').slice(1, 3).join('/'),
        ),
    ),
].sort()

const filesIn = (folder: string): Project =>
    Object.fromEntries(
        Object.entries(code)
            .filter(([file]) => file.startsWith(folder))
            .map(([file, text]) => [file.slice(folder.length), text]),
    )

export const startOf = (lesson: string): Project =>
    Object.fromEntries(
        Object.entries(filesIn(`./${lesson}/`)).filter(([path]) => !path.startsWith('solution/')),
    )

/** The files that the reader changes, as they are at the end. */
export const changesOf = (lesson: string) => filesIn(`./${lesson}/solution/`)

export const solutionOf = (lesson: string): Project => ({
    ...startOf(lesson),
    ...changesOf(lesson),
})

/** Finds the file that a relative import means, such as `./data` in `App.vue`. */
function resolve(project: Project, from: string, name: string) {
    const { pathname } = new URL(name, `file:///${from}`)
    const path = ['', '.ts', '.js'].map((ending) => pathname.slice(1) + ending)
    const found = path.find((path) => path in project)
    if (!found) throw new Error(`${from} imports ${name}, which is not a file of the lesson`)
    return found
}

/** Leaves out the files that no other file imports, starting from `App.vue`. */
function usedFiles(project: Project): Project {
    const used = new Set(['App.vue'])
    // A set also goes through what is added on the way
    for (const path of used) {
        for (const [, name] of project[path].matchAll(/(?:from|import) '(\.[^']+)'/g)) {
            used.add(resolve(project, path, name))
        }
    }
    return Object.fromEntries(Object.entries(project).filter(([path]) => used.has(path)))
}

/** The file that the editor shows when the lesson opens. */
function openedBy(track: string, folder: string): string {
    const lessons = learn.tracks.find(({ id }) => id === track)?.lessons ?? []
    const lesson = lessons.find((lesson) => lesson.folder === folder)
    return (lesson as { open?: string } | undefined)?.open ?? 'App.vue'
}

const paths = Object.values(routes).map(({ path }) => path)

/** The packages that the live preview has. */
const packages: Record<string, unknown> = { vue, buefy }

/**
 * The code without comments and without the components that it imports. The preview registers all
 * of them, so importing one changes nothing that the reader can see.
 */
const withoutComponents = (code: string) =>
    unformatted(
        code
            .replace(/^\/\/ .*/gm, '')
            .replace(/import \{([^}]*)\} from 'buefy'/g, (_, names: string) =>
                names.replace(/\bB[A-Z]\w*,?/g, '').trim(),
            ),
    ).replace('<script setup lang="ts"></script>', '')

const NO_SCRIPT = '<script setup>/* empty */</script>'

function compileVue(source: string, isOldApp: boolean): string {
    const { descriptor, errors } = parse(source)
    if (errors.length) throw errors[0]

    // `compileScript()` needs a script, which a component with only slots doesn't have
    if (!descriptor.script && !descriptor.scriptSetup) {
        return compileVue(`${source}${NO_SCRIPT}`, isOldApp)
    }

    const { content } = compileScript(descriptor, { id: 'lesson', inlineTemplate: true })
    if (!descriptor.scriptSetup) {
        const template = compileTemplate({
            source: descriptor.template!.content,
            filename: 'lesson.vue',
            id: 'lesson',
        })
        if (template.errors.length) throw template.errors[0]
        const component = rewriteDefault(content, 'component')
        return `${component}\n${template.code}\ncomponent.render = render\nexport default component`
    }
    // The preview registers all of Buefy, so Vue doesn't warn about a component without an import
    const missing = /_resolveComponent\("([^"]+)"/.exec(content)
    if (missing && !isOldApp) throw new Error(`<${missing[1]}> is not imported`)
    return content
}

function compile(project: Project, isOldApp: boolean): Component {
    const modules: Record<string, { exports: unknown }> = {}

    function run(path: string) {
        if (path in modules) return modules[path].exports
        const module = (modules[path] = { exports: {} })
        if (path.endsWith('.css')) return module.exports

        const source = path.endsWith('.vue') ? compileVue(project[path], isOldApp) : project[path]
        const { outputText } = transpileModule(source, {
            compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ESNext },
        })
        const load = (name: string) => {
            if (name.startsWith('.')) return run(resolve(project, path, name))
            if (name in packages) return packages[name]
            throw new Error(`The live preview has no package "${name}"`)
        }
        new Function('require', 'module', 'exports', outputText)(load, module, module.exports)
        return module.exports
    }

    return (run('App.vue') as { default: Component }).default
}

/**
 * Shows an app as the live preview does.
 *
 * @param isOldApp - Allows components without an import, as in an app that registers all of them.
 */
export function mountApp(project: Project, isOldApp = true) {
    // Goes away with the content of the page, which each test empties
    for (const { content } of parse(project['App.vue']).descriptor.styles) {
        document.body.appendChild(document.createElement('style')).textContent = content
    }
    return mount(compile(project, isOldApp), {
        attachTo: document.body,
        global: {
            plugins: [buefy.default],
            // The element of a stubbed transition would be between a row and its details
            stubs: { transition: false },
            // As in the browser, where an error in a function of the lesson stops only that one
            config: { errorHandler: (error) => console.error(error) },
        },
    })
}

/** Finds a control as people do, by its label. */
export function control(page: VueWrapper, label: string) {
    const found = page
        .findAll<HTMLInputElement | HTMLSelectElement>('input, select')
        .find(({ element }) => element.labels?.[0]?.textContent?.trim() === label)
    if (!found) throw new Error(`No control has the label "${label}"`)
    return found
}

/**
 * Defines the tests of a track.
 *
 * @param steps - What the reader does in each step of the text, with the code that is shown there.
 * None for a lesson that gives a brief: it says what the page must do, and not how to get there.
 * @param checks - By the name of the lesson's folder, a test for each `LearnCheck` in its text, by
 * the words of it and in the same order. So no text can promise what the solution doesn't do. The
 * layout and the focus of the browser are out of reach of jsdom.
 * @param options - `isOldApp` is for a track with code from older apps: its lessons don't build on
 * each other, and use the components that `app.use(Buefy)` registers without an import.
 * `examples` says how many blocks of code only show something, by the folder of the lesson. No step
 * uses them, so the spec file of the track tests them on its own.
 */
export function testTrack(
    track: string,
    steps: Steps,
    checks: Record<string, Record<string, Check>>,
    { isOldApp = false, examples = {} }: Options = {},
) {
    const open = (project: Project) => mountApp(project, isOldApp)

    enableAutoUnmount(afterEach)

    beforeEach(() => {
        vi.useFakeTimers()
        vi.spyOn(console, 'warn')
        vi.spyOn(console, 'error')
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.restoreAllMocks()
        document.body.innerHTML = ''
    })

    function expectNoWarnings() {
        expect(vi.mocked(console.warn).mock.calls).toEqual([])
        expect(vi.mocked(console.error).mock.calls).toEqual([])
    }

    async function run(check: Check, project: Project) {
        try {
            const page = open(project)
            // Fields link their labels after the first render
            await vue.nextTick()
            await check(page, (change, path = 'App.vue') => {
                const changed = change(project[path])
                expect(changed).not.toBe(project[path])
                // The labels of the page before have the same ids
                document.body.innerHTML = ''
                return open({ ...project, [path]: changed })
            })
        } finally {
            // A dialog that is still open is an app of its own, and would hear the next Escape too
            document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
            await vi.advanceTimersByTimeAsync(300)
        }
    }

    const folders = lessons
        .filter((lesson) => lesson.startsWith(`${track}/`))
        .map((lesson) => lesson.slice(track.length + 1))

    it('has checks and steps for each lesson', () => {
        expect(Object.keys(checks)).toEqual(folders)
        expect(Object.keys(steps)).toEqual(folders)
    })

    describe.each(folders)('%s', (folder) => {
        const lesson = `${track}/${folder}`
        const tests = checks[folder] ?? {}

        const openText = async () =>
            mount((await texts[`./${lesson}/Text.vue`]()) as Component, {
                global: {
                    plugins: [buefy.default],
                    directives: { highlight: {} },
                    stubs: { RouterLink: RouterLinkStub },
                },
            })

        it('has a text with a hint, and with the checks that are tested here', async () => {
            const text = await openText()
            expect(text.get('details > summary').text()).toBe('Hint')

            const promises = text
                .findAllComponents(LearnCheck)
                .map((check) => check.text().replace(/\s+/g, ' '))
            expect(promises).toEqual(Object.keys(tests))

            for (const link of text.findAllComponents(RouterLinkStub)) {
                const to: string | { name: string } = link.props('to')
                if (typeof to === 'string') {
                    expect(paths).toContain(to)
                    continue
                }
                expect(Object.keys(routes)).toContain(to.name)
                // A lesson or its track, by the title that it has now
                const linked = learn.tracks.find(({ id }) => id === to.name.split('/')[1])
                if (linked) expect([routes[to.name].title, linked.title]).toContain(link.text())
            }
            expectNoWarnings()
        })

        it('has steps that lead from the start to the solution', async () => {
            const { said, hint, unused } = readSteps(await openText(), openedBy(track, folder))
            expect(said).toHaveLength(steps[folder].length)

            const project = startOf(lesson)
            for (const [i, step] of steps[folder].entries()) {
                const { file } = said[i]
                expect(Object.keys(project)).toContain(file)
                const before = project[file]
                project[file] = step(before, said[i])
                expect(
                    withoutComponents(project[file]),
                    `Step ${i + 1} only imports a component`,
                ).not.toBe(withoutComponents(before))
                // Readers see the result after each step, and a warning would look like a mistake
                document.body.innerHTML = ''
                open(project)
                await vue.nextTick()
                expectNoWarnings()
            }
            expect(unused()).toHaveLength(examples[folder] ?? 0)

            const isBrief = !steps[folder].length
            for (const [file, solution] of isBrief ? [] : Object.entries(solutionOf(lesson))) {
                expect(unformatted(project[file]), file).toBe(unformatted(solution))
            }

            const solutions = Object.values(changesOf(lesson)).map(unformatted).join('\n')
            // Dots in a hint stand for code that it leaves out
            for (const part of hint.flatMap((code) => code.split('...'))) {
                expect(solutions).toContain(unformatted(part.trim()))
            }
        })

        it('starts without warnings, and with the task still to do', async () => {
            open(startOf(lesson))
            await vue.nextTick()
            expectNoWarnings()

            // One check that fails is enough, and each of them takes time
            let isDone = true
            for (const check of Object.values(tests)) {
                document.body.innerHTML = ''
                isDone = await run(check, startOf(lesson)).then(
                    () => true,
                    () => false,
                )
                if (!isDone) break
            }
            expect(isDone).toBe(false)
        })

        it.each(Object.entries(tests))('solution: %s', async (_text, check) => {
            await run(check, solutionOf(lesson))
            expectNoWarnings()
        })

        it('starts where it should, and has no file that nothing uses', () => {
            const start = startOf(lesson)
            const previous = folders[folders.indexOf(folder) - 1]
            // The start can have more files, and leaves out those that the lesson before gave up
            if (previous && !isOldApp)
                expect(start).toMatchObject(usedFiles(solutionOf(`${track}/${previous}`)))

            const used = { ...usedFiles(start), ...usedFiles(solutionOf(lesson)) }
            expect(Object.keys(used).sort()).toEqual(Object.keys(solutionOf(lesson)).sort())
        })
    })
}
