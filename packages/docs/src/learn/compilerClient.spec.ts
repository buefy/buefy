import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { compilerDocument, createCompilerClient, readResult } from './compilerClient'
import type { CompilerRequest } from './compilerClient'
import { loadFrame, useFakeClock } from './testFrame'

const files = { 'App.vue': '<template />' }
const code = {
    modules: [
        { path: 'x.ts', parts: ['a'] },
        { path: 'App.vue', parts: ['import ', 0] },
    ],
    css: '',
    places: { 'App.vue:0': 'while (a)' },
    tags: { 'App.vue': { p: 1 } },
    packageImports: [{ file: 'App.vue', module: 'vue', names: ['ref'] }],
}

describe('compilerDocument', () => {
    it('can load the compiler and nothing else, and evaluates no text', () => {
        const page = new DOMParser().parseFromString(
            compilerDocument('https://buefy.org/next/'),
            'text/html',
        )
        const file = 'https://buefy.org/next/learn-runtime/compiler.js'
        const policy = page.querySelector('meta[http-equiv]')!
        expect(policy.getAttribute('content')).toBe(
            `default-src 'none'; script-src ${file}; base-uri 'none'; form-action 'none'`,
        )
        const scripts = [...page.querySelectorAll('script')]
        expect(scripts.map(({ src, textContent }) => [src, textContent])).toEqual([[file, '']])
        expect(policy.compareDocumentPosition(scripts[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })
})

describe('readResult', () => {
    it('takes what the compiler sends', () => {
        expect(readResult({ code }, files)).toEqual({ code })
        const problem = { kind: 'compile', message: 'x', file: 'App.vue', line: 2 }
        expect(readResult({ problems: [problem] }, files)).toEqual({ problems: [problem] })
    })

    it.each([
        null,
        'x',
        {},
        { problems: [] },
        { problems: [{ message: {} }] },
        { code: { ...code, css: {} } },
        { code: { ...code, modules: [] } },
        { code: { ...code, modules: [{ path: 'App.vue', parts: [0] }] } },
        { code: { ...code, modules: [{ path: 'App.vue', parts: [{}] }] } },
        { code: { ...code, places: null } },
        { code: { ...code, tags: null } },
    ])('ignores %j', (value) => {
        expect(readResult(value, files)).toBeNull()
    })

    it('limits the number and length of problems', () => {
        const problems = Array.from({ length: 999 }, () => ({ message: 'x'.repeat(9999) }))
        const result = readResult({ problems }, files) as { problems: { message: string }[] }
        expect(result.problems).toHaveLength(50)
        expect(result.problems[0].message).toHaveLength(2000)
    })

    it('leaves out files that the project does not have', () => {
        const places = { 'toString:0': 'x', 'App.vue:0': 1 }
        const packageImports = [{ file: 'toString', module: 'vue', names: [] }]
        const tags = { toString: { p: 1 }, 'App.vue': { p: 'x' } }
        const result = readResult({ code: { ...code, places, tags, packageImports } }, files)
        expect(result).toEqual({ code: { ...code, places: {}, tags: {}, packageImports: [] } })
    })
})

describe('createCompilerClient', () => {
    beforeEach(() => void useFakeClock())
    afterEach(() => {
        vi.useRealTimers()
        document.body.replaceChildren()
    })

    const frames = () => [...document.querySelectorAll('iframe')]
    /** Plays the page in the last frame, which answers nothing without `reply`. */
    function answer(reply?: (request: CompilerRequest) => unknown) {
        loadFrame(frames().at(-1)!, (port) => {
            port.onmessage = ({ data }) => reply && port.postMessage(reply(data))
            port.postMessage({ type: 'ready' })
        })
    }

    it('compiles in a hidden frame without an origin', async () => {
        const result = createCompilerClient().compile(files)
        const [frame] = frames()
        expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
        expect(frame.hidden).toBe(true)
        answer(({ id }) => ({ type: 'result', id, result: { code } }))
        expect(await result).toEqual({ code })
    })

    it('ends a compilation that takes too long, and pauses before the next frame', async () => {
        const client = createCompilerClient()
        const result = client.compile(files)
        answer()
        await client.prepare()
        await vi.advanceTimersByTimeAsync(15_000)
        expect(await result).toMatchObject({ problems: [{ message: /more than 15 seconds/ }] })
        expect(frames()).toEqual([])
        client.prepare().catch(() => {})
        expect(frames()).toEqual([])
        await vi.advanceTimersByTimeAsync(1200)
        expect(frames()).toHaveLength(1)
        client.dispose()
    })

    it('fails when the frame does not load, or opens another page', async () => {
        const client = createCompilerClient()
        const slow = client.compile(files).catch(String)
        await vi.advanceTimersByTimeAsync(60_000)
        expect(await slow).toContain('did not load')
        expect(frames()).toEqual([])

        const gone = client.compile(files).catch(String)
        answer()
        await client.prepare()
        frames()[0].dispatchEvent(new Event('load'))
        expect(await gone).toContain('has left')
    })
})
