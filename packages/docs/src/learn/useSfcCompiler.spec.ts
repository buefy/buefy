import { effectScope, nextTick, shallowRef, watch } from 'vue'
import type { EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { CompiledCode } from './compileSfc'
import type { Problem } from './problems'
import type { Project } from './project'
import { useSfcCompiler } from './useSfcCompiler'

type Result = { code: CompiledCode } | { problems: Problem[] }
const compiler = {
    prepare: vi.fn(async () => {}),
    compile: vi.fn(async (files: Project): Promise<Result> => ({
        code: {
            modules: [{ path: 'App.vue', parts: [files['App.vue']] }],
            css: '',
            places: {},
            tags: {},
            packageImports: [],
        },
    })),
    dispose: vi.fn(),
    stop: vi.fn(),
}
vi.mock('./compilerClient', () => ({ createCompilerClient: () => compiler }))

let scope: EffectScope
const files = shallowRef<Project>({})
const use = (held: boolean) => scope.run(() => useSfcCompiler(files, { held }))!

beforeEach(() => {
    vi.clearAllMocks()
    files.value = { 'App.vue': 'a' }
    scope = effectScope()
})
afterEach(() => scope.stop())

it('remembers that the code is from a link until there is other code', async () => {
    const live = use(true)
    expect(live.isFromLink.value).toBe(true)
    await live.run()
    files.value = { 'App.vue': 'b' }
    expect([live.held.value, live.isFromLink.value]).toEqual([false, true])
    live.restart(false, true)
    expect(live.isFromLink.value).toBe(true)
    compiler.dispose.mockClear()
    live.restart()
    expect(live.isFromLink.value).toBe(false)
    expect(compiler.dispose).toHaveBeenCalledOnce()
})

it('runs corrected code after a hang by itself', async () => {
    const live = use(false)
    await live.run()
    live.preview.failure('hung', true)
    expect(compiler.stop).toHaveBeenCalledOnce()
    expect(live.compiled.value).toBeNull()
    expect(live.state.value).toBe('loading')
    await vi.waitFor(() => expect(live.compiled.value).not.toBeNull())
    expect(live.failure.value).toBeNull()
    expect(live.problems.value).toEqual([])
})

it('does not run code from a link when the code before it hung', async () => {
    const live = use(false)
    await live.run()
    live.restart(true)
    compiler.compile.mockClear()
    live.preview.failure('hung', true)
    await nextTick()
    expect(compiler.compile).not.toHaveBeenCalled()
    expect(live.state.value).toBe('held')
})

it('explains a hang, and does not run the same code again', async () => {
    const live = use(false)
    await live.run()
    compiler.compile.mockClear()
    live.preview.failure('hung', false)
    await nextTick()
    expect(live.state.value).toBe('error')
    expect(live.problems.value[0].message).toContain('did not answer')
    expect(compiler.compile).not.toHaveBeenCalled()
})

it('waits with a new error until the reader pauses, but not with one that is known', async () => {
    vi.useFakeTimers()
    try {
        const live = use(false)
        await live.run()
        const fail = (message: string) =>
            compiler.compile.mockResolvedValueOnce({ problems: [{ kind: 'compile', message }] })
        fail('one')
        files.value = { 'App.vue': 'b' }
        await vi.advanceTimersByTimeAsync(1000)
        expect(live.problems.value).toEqual([])
        await vi.advanceTimersByTimeAsync(500)
        expect(live.problems.value).toMatchObject([{ message: 'one' }])
        expect(live.notes.value).toEqual({ code: 'has a problem', result: 'has a problem' })
        fail('two')
        files.value = { 'App.vue': 'c' }
        await vi.advanceTimersByTimeAsync(400)
        expect(live.problems.value).toMatchObject([{ message: 'two' }])
    } finally {
        vi.useRealTimers()
    }
})

it.each(['run', 'restart'] as const)(
    'replaces the frames after a pause when the preview does not answer: %s',
    async (action) => {
        const live = use(false)
        await live.run()
        live.preview.waiting(true)
        void live[action]()
        expect(compiler.stop).toHaveBeenCalledOnce()
        expect(live.compiled.value).toBeNull()
        live.preview.waiting(false)
        void live[action]()
        expect(compiler.stop).toHaveBeenCalledOnce()
    },
)

it('removes the compiler too when the result could not load, so that "Try again" works', async () => {
    const live = use(false)
    await live.run()
    live.preview.failure('unavailable', false)
    expect(compiler.stop).toHaveBeenCalledOnce()
    expect(live.state.value).toBe('unavailable')
    await live.run()
    expect(live.failure.value).toBeNull()

    compiler.stop.mockClear()
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    compiler.compile.mockRejectedValueOnce(new Error('The compiler did not load'))
    await live.run()
    expect(live.state.value).toBe('unavailable')
    expect(compiler.stop).toHaveBeenCalledOnce()
    expect(live.compiled.value).toBeNull()
})

describe('a component that does not exist', () => {
    const missing = {
        kind: 'missing' as const,
        message: 'There is no component “b-buton”.',
        file: 'App.vue',
        place: 'b-buton',
    }
    /** The compiler gives these next. The text of the module says whether it is another one. */
    const compileTo = (text: string, line: number) =>
        compiler.compile.mockResolvedValueOnce({
            code: {
                modules: [{ path: 'App.vue', parts: [text] }],
                css: '',
                places: {},
                tags: { 'App.vue': { 'b-buton': line } },
                packageImports: [],
            },
        })
    async function edit(code: string) {
        files.value = { 'App.vue': code }
        await vi.advanceTimersByTimeAsync(2000)
    }
    async function start() {
        const live = use(false)
        compileTo('one', 2)
        await live.run()
        live.preview.start()
        live.preview.problem(missing)
        live.preview.rendered()
        return live
    }
    beforeEach(() => void vi.useFakeTimers())
    afterEach(() => void vi.useRealTimers())

    it('is a mistake with a line, and not an error', async () => {
        const live = await start()
        expect(live.state.value).toBe('flawed')
        expect(live.notes.value.code).toBe('has a problem')
        const { kind, message, file } = missing
        expect(live.problems.value).toEqual([{ kind, message, file, line: 2 }])
        live.preview.problem({ kind: 'runtime', message: 'thrown' })
        expect(live.state.value).toBe('error')
    })

    it('leaves the state alone for a warning', async () => {
        const live = use(false)
        await live.run()
        live.preview.start()
        live.preview.problem({ kind: 'warning', message: 'harmless' })
        live.preview.rendered()
        expect(live.state.value).toBe('current')
        expect(live.notes.value.code).toBeUndefined()
    })

    it.each([
        ['flawed', missing],
        ['error', { kind: 'runtime' as const, message: 'thrown' }],
    ])('never says in between that all is well: %s', async (state, problem) => {
        const live = await start()
        live.preview.start()
        live.preview.problem(problem)
        live.preview.rendered()
        const states: string[] = []
        scope.run(() => watch(live.state, (value) => states.push(value), { flush: 'sync' }))
        compileTo('two', 2)
        await edit('b')
        live.preview.start()
        live.preview.problem({ kind: 'warning', message: 'harmless' })
        live.preview.problem(problem)
        live.preview.rendered()
        expect(live.state.value).toBe(state)
        expect(states).toEqual([])
    })

    it('never says so between an error of the compiler and the result', async () => {
        const live = await start()
        compiler.compile.mockResolvedValueOnce({ problems: [{ kind: 'compile', message: 'x' }] })
        await edit('b')
        expect(live.state.value).toBe('stale')
        const states: string[] = []
        scope.run(() => watch(live.state, (value) => states.push(value), { flush: 'sync' }))
        compileTo('two', 2)
        await edit('c')
        live.preview.start()
        live.preview.problem(missing)
        live.preview.rendered()
        expect(states).toEqual(['flawed'])
    })

    it('goes away when the next run does not report, and the result counts as loading', async () => {
        const live = await start()
        compiler.compile.mockResolvedValueOnce({ problems: [{ kind: 'compile', message: 'x' }] })
        await edit('b')
        compileTo('two', 2)
        files.value = { 'App.vue': 'c' }
        await vi.advanceTimersByTimeAsync(400)
        live.preview.start()
        await vi.advanceTimersByTimeAsync(2900)
        expect(live.state.value).toBe('stale')
        await vi.advanceTimersByTimeAsync(200)
        expect(live.state.value).toBe('loading')
        expect(live.problems.value).toEqual([])
        live.preview.rendered()
        expect(live.state.value).toBe('current')
        await vi.advanceTimersByTimeAsync(5000)
        expect(live.state.value).toBe('current')
    })

    it('goes away when it is corrected after a run that never renders', async () => {
        const live = await start()
        await edit('b')
        live.preview.start()
        await vi.advanceTimersByTimeAsync(4000)
        expect(live.state.value).toBe('loading')
        compiler.compile.mockResolvedValueOnce({ problems: [{ kind: 'compile', message: 'x' }] })
        await edit('c')
        expect(live.state.value).toBe('error')
        // the same code as before the mistake, so nothing runs again
        await edit('b')
        expect(live.problems.value).toEqual([])
        expect(live.state.value).toBe('loading')
    })

    it('goes away when the next run has none', async () => {
        const live = await start()
        compileTo('two', 2)
        await edit('b')
        live.preview.start()
        live.preview.rendered()
        expect(live.state.value).toBe('current')
        expect(live.problems.value).toEqual([])
    })

    it('moves with its line when nothing runs again', async () => {
        const live = await start()
        compileTo('one', 4)
        await edit('\n\na')
        expect(live.problems.value).toMatchObject([{ kind: 'missing', line: 4 }])
        expect(live.state.value).toBe('flawed')
    })
})
