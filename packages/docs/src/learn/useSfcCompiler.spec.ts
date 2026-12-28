import { effectScope, nextTick, shallowRef } from 'vue'
import type { EffectScope } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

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

it('says that the code runs with a mistake when a component is missing, and where', async () => {
    files.value = { 'App.vue': '<template>\n<b-buton />\n</template>' }
    const live = use(false)
    await live.run()
    live.preview.rendered()
    live.preview.problem({ kind: 'warning', message: 'harmless' })
    expect(live.state.value).toBe('current')
    expect(live.notes.value.code).toBeUndefined()
    const message = 'There is no component “b-buton”.'
    live.preview.problem({ kind: 'missing', message, file: 'App.vue', place: 'b-buton' })
    expect(live.state.value).toBe('flawed')
    expect(live.notes.value.code).toBe('has a problem')
    expect(live.problems.value[1]).toEqual({ kind: 'missing', message, file: 'App.vue', line: 2 })
    live.preview.problem({ kind: 'runtime', message: 'thrown' })
    expect(live.state.value).toBe('error')
})
