import type { CompiledCode, CompiledModule, CompileResult } from './compileSfc'
import { PAUSE_AFTER_HANG, protectPage, siteUrl } from './pagePolicy'
import type { Problem } from './problems'
import type { Project } from './project'
import { RUNTIME_FILES, RUNTIME_FOLDER } from './runtimeFiles'

export interface CompilerRequest {
    id: number
    files: Project
}
/** Code from a link could have taken over the frame, so don't trust these. */
export type CompilerReply =
    | { type: 'ready' }
    | { type: 'result'; id: number; result: CompileResult }
    | { type: 'failed'; id: number; message: string }

/** Until then the frame has to load, in ms. The compiler is large, and a connection can be slow. */
const LOAD_TIME = 60_000
/** From then on only the frame itself can be slow to answer. */
const START_TIME = 5000
/** Compiling takes a slow phone about a second. */
const COMPILE_SECONDS = 15

/** The page in the iframe of the compiler, which can load the compiler and nothing else. */
export function compilerDocument(site: string): string {
    const file = new URL(`${RUNTIME_FOLDER}/${RUNTIME_FILES.compiler}`, site).href
    // Without `unsafe-eval` it can't make code of text either
    return `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${file}; base-uri 'none'; form-action 'none'">
<title>Compiler</title>
<script type="module" crossorigin src="${file}"></script>`
}

/** More would only make the page slow. */
const MAX_PROBLEMS = 50
const MAX_MESSAGE = 2000

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null
const isTextList = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every((item) => typeof item === 'string')

function readProblem(value: unknown): Problem | null {
    if (!isObject(value) || typeof value.message !== 'string') return null
    const { message, file, line } = value
    return {
        kind: 'compile',
        message: message.slice(0, MAX_MESSAGE),
        file: typeof file === 'string' ? file : undefined,
        line: Number.isInteger(line) ? (line as number) : undefined,
    }
}

function readModule(value: unknown, index: number): CompiledModule | null {
    if (!isObject(value) || typeof value.path !== 'string' || !Array.isArray(value.parts)) {
        return null
    }
    const isPart = (part: unknown) =>
        typeof part === 'string' ||
        (Number.isInteger(part) && (part as number) >= 0 && (part as number) < index)
    return value.parts.every(isPart) ? { path: value.path, parts: value.parts } : null
}

/**
 * Returns the result with only the fields it should have, or `null` for anything else. The page
 * only shows it as text, or gives it to the preview.
 */
export function readResult(value: unknown, files: Project): CompileResult | null {
    if (!isObject(value)) return null
    if (Array.isArray(value.problems)) {
        const problems = value.problems.slice(0, MAX_PROBLEMS).map(readProblem)
        return problems.length && problems.every((problem) => problem !== null)
            ? { problems }
            : null
    }
    const { code } = value
    if (!isObject(code) || typeof code.css !== 'string' || !Array.isArray(code.modules)) {
        return null
    }
    const modules = code.modules.map(readModule)
    if (!modules.length || !modules.every((module) => module !== null)) return null
    if (!isObject(code.places) || !isObject(code.tags)) return null
    if (!Array.isArray(code.packageImports)) return null
    // `id` of a guard is the path of its file and a number
    const isPlace = ([id, text]: [string, unknown]) =>
        typeof text === 'string' && Object.hasOwn(files, id.slice(0, id.lastIndexOf(':')))
    const isTags = ([file, lines]: [string, unknown]) =>
        Object.hasOwn(files, file) &&
        isObject(lines) &&
        Object.values(lines).every(Number.isInteger)
    const isImport = (item: unknown) =>
        isObject(item) &&
        typeof item.file === 'string' &&
        Object.hasOwn(files, item.file) &&
        typeof item.module === 'string' &&
        isTextList(item.names)
    return {
        code: {
            modules,
            css: code.css,
            places: Object.fromEntries(
                Object.entries(code.places).filter(isPlace),
            ) as CompiledCode['places'],
            tags: Object.fromEntries(
                Object.entries(code.tags).filter(isTags),
            ) as CompiledCode['tags'],
            packageImports: code.packageImports.filter(isImport),
        },
    }
}

interface Waiting {
    files: Project
    resolve: (result: CompileResult) => void
    reject: (error: Error) => void
}

/**
 * Compiles in a hidden iframe that has no origin and no network, so nothing in the code can
 * reach this page even if a mistake in a compiler runs it.
 */
export function createCompilerClient() {
    let frame: HTMLIFrameElement | undefined
    let connection: Promise<MessagePort> | undefined
    let closePort = () => {}
    let lastId = 0
    let hungAt = -Infinity
    const waiting = new Map<number, Waiting>()

    /** Removes the frame. The next call makes another one. */
    function dispose(reason = 'The compiler was closed') {
        closePort()
        frame?.remove()
        frame = undefined
        connection = undefined
        for (const { reject } of waiting.values()) reject(new Error(reason))
        waiting.clear()
    }

    /** Like {@link dispose}, for a frame that hangs, or shares its process with one that does. */
    function stop() {
        hungAt = performance.now()
        dispose()
    }

    function onReply(reply: unknown) {
        if (!isObject(reply) || typeof reply.id !== 'number') return
        const call = waiting.get(reply.id)
        if (!call) return
        waiting.delete(reply.id)
        const result = reply.type === 'result' && readResult(reply.result, call.files)
        if (result) call.resolve(result)
        else call.reject(new Error(`The compiler failed: ${String(reply.message)}`))
    }

    function connect() {
        protectPage()
        const current = document.createElement('iframe')
        frame = current
        current.hidden = true
        current.title = 'Compiler'
        current.setAttribute('sandbox', 'allow-scripts')
        current.referrerPolicy = 'no-referrer'
        current.srcdoc = compilerDocument(siteUrl())
        return new Promise<MessagePort>((resolve, reject) => {
            const fail = (reason: string) => {
                clearTimeout(timer)
                reject(new Error(reason))
                if (frame === current) dispose(reason)
            }
            let timer = setTimeout(() => fail('The compiler did not load'), LOAD_TIME)
            const { port1, port2 } = new MessageChannel()
            closePort = () => {
                clearTimeout(timer)
                port1.close()
                reject(new Error('The compiler was closed'))
            }
            port1.onmessage = ({ data }) => {
                if (!isObject(data) || data.type !== 'ready') return
                clearTimeout(timer)
                port1.onmessage = (event) => onReply(event.data)
                resolve(port1)
            }
            let hasLoaded = false
            current.addEventListener('load', () => {
                // Only another page in the same frame causes a second one
                if (hasLoaded) return fail('The compiler has left')
                hasLoaded = true
                clearTimeout(timer)
                timer = setTimeout(() => fail('The compiler did not start'), START_TIME)
                current.contentWindow!.postMessage(null, '*', [port2])
            })
            const wait = hungAt + PAUSE_AFTER_HANG - performance.now()
            const append = () => frame === current && document.body.append(current)
            if (wait > 0) setTimeout(append, wait)
            else append()
        })
    }

    /** Loads the compiler, which is large. Again after a failure, such as a lost connection. */
    const prepare = () => (connection ??= connect())

    async function compile(files: Project): Promise<CompileResult> {
        const port = await prepare()
        const id = ++lastId
        return new Promise((resolve, reject) => {
            // Counting seconds, not time, keeps a computer that slept from looking slow
            let seconds = 0
            const timer = setInterval(() => {
                if (++seconds < COMPILE_SECONDS) return
                const message = `Compiling took more than ${COMPILE_SECONDS} seconds, so it was stopped. Is there a very long or deeply nested expression?`
                resolve({ problems: [{ kind: 'compile', message }] })
                clearInterval(timer)
                waiting.delete(id)
                stop()
            }, 1000)
            waiting.set(id, {
                files,
                resolve: (result) => {
                    clearInterval(timer)
                    resolve(result)
                },
                reject: (error) => {
                    clearInterval(timer)
                    reject(error)
                },
            })
            port.postMessage({ id, files } satisfies CompilerRequest)
        })
    }

    return { prepare, compile, dispose, stop }
}
