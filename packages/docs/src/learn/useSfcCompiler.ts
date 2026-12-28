import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'

import { createCompilerClient } from './compilerClient'
import type { CompiledCode } from './compileSfc'
import { findImport, findLine } from './problems'
import type { Problem } from './problems'
import type { Project } from './project'

/** Pause after the last key before the code runs. The long one is for slow devices. */
const DELAY = 400
const LONG_DELAY = 1000
/** Pause after the last key before a new error shows. Half a line of code is always wrong. */
const ERROR_DELAY = 1500
/**
 * Until then the outcome of the last run stays. Code can wait forever before it renders. Longer
 * than `TIME_LIMIT` of the preview, so that an endless loop is reported first.
 */
const RUN_TIME = 3000
/** A compilation that takes longer than this is noticed while typing. */
const SLOW_COMPILATION = 300

type RuntimeProblem = Omit<Problem, 'line'> & {
    /** See `PreviewReply`. */
    place?: string
}

/** Why there is no result: it didn't answer, it opened another page, or it didn't load. */
export type Failure = 'hung' | 'left' | 'unavailable'
/** `flawed` is the current code, which runs but can't be what the reader wants. */
export type LiveState =
    'loading' | 'held' | 'current' | 'flawed' | 'stale' | 'error' | 'unavailable'

/**
 * The reader's files, compiled while the reader types. `CodeWork` shows it with
 * `CodeEditor`, `ProblemsPanel` and `SandboxPreview`.
 */
export function useSfcCompiler(
    /** From `useProject()`. */
    files: Ref<Project>,
    options: {
        /**
         * For code that somebody else wrote. It neither compiles nor runs until `run()` is
         * called, which only a click or key of the reader may do.
         */
        held?: boolean
        /** While this is `true` the code only runs when `run()` is called, or when it ends. */
        paused?: Ref<boolean>
    } = {},
) {
    const { paused = ref(false) } = options
    const held = ref(options.held ?? false)
    /** Stays `true` after `run()`, and after changes, until there are other files. */
    const isFromLink = ref(held.value)
    /** The last version without a mistake. It stays on screen while the reader types. */
    const compiled = shallowRef<CompiledCode | null>(null)
    /** Another number asks for a new frame, where nothing is left of the last run. */
    const session = ref(0)
    const compileProblems = shallowRef<Problem[]>([])
    /** Without their lines, which move when the reader adds a line above. */
    const runtimeProblems = shallowRef<RuntimeProblem[]>([])
    /** Those of the run that has started. They replace the last ones when it has rendered. */
    let nextProblems: RuntimeProblem[] = []
    /** From a new version of the code until the preview has said how it went. */
    let isRunning = false
    /** Whether `compileProblems` are of an older version, and only stay until the next result. */
    let isCorrected = false
    /** While the reader types, and there was no error before. */
    const isTyping = ref(false)
    const failure = ref<Failure | null>(null)
    const hasRendered = ref(false)
    /** The version that `runtimeProblems` are of, to find their lines. */
    const located = shallowRef<{ files: Project; code: CompiledCode | null }>({
        files: {},
        code: null,
    })
    /** What `compiled` comes from. */
    let compiledFiles: Project = {}
    const compiler = createCompilerClient()
    let isDirty = true
    let isCompiling = false
    let isPreviewWaiting = false
    let latest = 0
    let delay = DELAY
    let timer: ReturnType<typeof setTimeout> | undefined
    let typingTimer: ReturnType<typeof setTimeout> | undefined
    let runTimer: ReturnType<typeof setTimeout> | undefined

    function endTyping() {
        clearTimeout(typingTimer)
        isTyping.value = false
    }

    const locateInCompiled = () => (located.value = { files: compiledFiles, code: compiled.value })

    /**
     * Shows how the last run went. Until then the problems of the one before stay, because the
     * state would say in between that all is well, and screen readers would read that out.
     */
    function showRun() {
        clearTimeout(runTimer)
        isRunning = false
        locateInCompiled()
        runtimeProblems.value = [...nextProblems]
        if (isCorrected) compileProblems.value = []
    }

    function startRun() {
        isRunning = true
        nextProblems = []
        clearTimeout(runTimer)
        runTimer = setTimeout(() => {
            hasRendered.value = false
            showRun()
            isRunning = true
        }, RUN_TIME)
    }

    async function compile(inNewFrame = false) {
        clearTimeout(timer)
        isDirty = false
        isCompiling = true
        const current = ++latest
        const project = files.value
        let result
        try {
            await compiler.prepare()
            const start = performance.now()
            result = await compiler.compile(project)
            if (performance.now() - start > SLOW_COMPILATION) delay = LONG_DELAY
        } catch (error) {
            if (current !== latest) return
            console.error(error)
            isCompiling = false
            failure.value = 'unavailable'
            // Perhaps a frame that hangs is in the way. "Try again" needs new ones after a pause.
            compiler.stop()
            compiled.value = null
            return
        }
        // The reader has typed on, or opened other code
        if (current !== latest) return
        isCompiling = false
        if ('problems' in result) {
            isCorrected = false
            compileProblems.value = result.problems
            return
        }
        isCorrected = true
        compiledFiles = project
        const { code } = result
        // After a change of a comment, or of a file that is not used, the app can go on
        const last = compiled.value
        const isSame = last && JSON.stringify(last.modules) === JSON.stringify(code.modules)
        compiled.value = isSame ? { ...code, modules: last.modules } : code
        if (inNewFrame || failure.value) {
            failure.value = null
            hasRendered.value = false
            session.value++
            startRun()
            showRun()
            isRunning = true
        } else if (!isSame) startRun()
        else if (!isRunning || !hasRendered.value) {
            // Nothing runs again, but the lines may have moved. A run that never renders doesn't
            // take the error away either.
            locateInCompiled()
            compileProblems.value = []
        }
    }

    /** Runs the code now, from a clean start. */
    function run() {
        held.value = false
        endTyping()
        if (isPreviewWaiting) {
            // It may hang. Without its frame a new one works after a pause.
            compiler.stop()
            compiled.value = null
        }
        return compile(true)
    }

    /**
     * For other files. Removes what is on screen.
     *
     * @param hold - See `held` of {@link useSfcCompiler}.
     * @param fromLink - For code of somebody else that may run, since the reader has agreed.
     */
    function restart(hold = false, fromLink = hold) {
        latest++
        isCompiling = false
        clearTimeout(timer)
        endTyping()
        // The old code may hang, with the compiler in the same process
        if (isPreviewWaiting) compiler.stop()
        // Nothing that such code may have done to the compiler goes on with the next one
        else if (isFromLink.value) compiler.dispose()
        held.value = hold
        isFromLink.value = fromLink
        compiled.value = null
        compileProblems.value = []
        startRun()
        showRun()
        failure.value = null
        hasRendered.value = false
        isDirty = true
        if (!hold && !paused.value) void compile()
    }

    /** Where the problem is. It can come from anybody's code, so nothing in it is certain. */
    function locate({ kind, message, file, place }: RuntimeProblem) {
        const { files, code } = located.value
        const { places = {}, tags = {}, packageImports = [] } = code ?? {}
        if (place && Object.hasOwn(places, place)) {
            const path = place.slice(0, place.lastIndexOf(':'))
            return { file: path, line: findLine(files[path], places[place]) }
        }
        if (file && Object.hasOwn(files, file)) {
            const isTag = kind === 'missing' && place && Object.hasOwn(tags[file] ?? {}, place)
            return { file, line: isTag ? tags[file][place] : undefined }
        }
        // Browsers don't say which file has the wrong name
        const [, name] = /provide an export named:? ['"]?([\w$]+)/.exec(message) ?? []
        const found = packageImports.find(({ names }) => names.includes(name))
        if (!found) return {}
        return { file: found.file, line: findImport(files[found.file], found.module) }
    }

    function onProblem(problem: RuntimeProblem) {
        if (nextProblems.some(({ message }) => message === problem.message)) return
        nextProblems.push(problem)
        // Code that fails may never render. After a warning the outcome is still open.
        if (!isRunning || problem.kind !== 'warning') showRun()
    }

    watch(
        files,
        () => {
            isDirty = true
            clearTimeout(timer)
            if (held.value || paused.value) return
            if (!problems.value.length) isTyping.value = true
            clearTimeout(typingTimer)
            typingTimer = setTimeout(endTyping, ERROR_DELAY)
            timer = setTimeout(() => compile(), delay)
        },
        // Before `restart()`, which compiles without the delay
        { flush: 'sync' },
    )
    watch(paused, (isPaused) => {
        clearTimeout(timer)
        if (!isPaused && isDirty && !held.value) void compile()
    })
    onScopeDispose(() => {
        latest++
        clearTimeout(timer)
        clearTimeout(typingTimer)
        clearTimeout(runTimer)
        compiler.dispose()
    })

    const problems = computed(() => {
        if (isTyping.value) return []
        // Those of the old version on screen would only confuse
        if (compileProblems.value.length) return compileProblems.value
        return runtimeProblems.value.map((problem): Problem => {
            const { kind, message } = problem
            return { kind, message, ...locate(problem) }
        })
    })
    const isWrong = computed(() => problems.value.some(({ kind }) => kind !== 'warning'))

    const state = computed((): LiveState => {
        if (held.value) return 'held'
        if (failure.value) return failure.value === 'unavailable' ? 'unavailable' : 'error'
        if (problems.value.some(({ kind }) => kind === 'compile' || kind === 'runtime'))
            return compileProblems.value.length && hasRendered.value ? 'stale' : 'error'
        if (!hasRendered.value) return 'loading'
        return isWrong.value ? 'flawed' : 'current'
    })

    return {
        held,
        isFromLink,
        compiled,
        session,
        failure,
        state,
        problems,
        /** For the tabs of a narrow screen. */
        notes: computed(() => {
            const note = 'has a problem'
            return {
                code: isWrong.value ? note : undefined,
                result: isWrong.value || failure.value ? note : undefined,
            }
        }),
        /** Loads the compiler before it is needed. */
        prepare: () => compiler.prepare().catch(() => {}),
        run,
        restart,
        /** For the events of `SandboxPreview`. */
        preview: {
            start: startRun,
            rendered: () => {
                showRun()
                hasRendered.value = true
            },
            waiting: (isWaiting: boolean) => (isPreviewWaiting = isWaiting),
            problem: onProblem,
            failure: (reason: Failure, isOutdated: boolean) => {
                // One that never loads can share its process with a compiler that hangs
                if (reason !== 'left') compiler.stop()
                showRun()
                // The reader has corrected the code while nothing answered, or opened other code
                if (reason === 'hung' && (isOutdated || isCompiling)) {
                    compiled.value = null
                    hasRendered.value = false
                    if (!held.value) void compile()
                    return
                }
                failure.value = reason
                if (reason !== 'hung') return
                const message =
                    'The result did not answer. An endless loop? Change the code and it runs again.'
                onProblem({ kind: 'runtime', message })
            },
        },
    }
}

export type LiveCode = ReturnType<typeof useSfcCompiler>
