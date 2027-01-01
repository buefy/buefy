<template>
    <div class="code-editor">
        <div ref="host" class="code-editor-host" />
        <div class="code-editor-foot">
            <span :id="hintId">
                {{ hint ?? 'Tab indents. To leave the editor, press Esc, then Tab.' }}
            </span>
            <span class="code-editor-position">{{ position }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { indentWithTab } from '@codemirror/commands'
import { indentUnit } from '@codemirror/language'
import { css } from '@codemirror/lang-css'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { vue } from '@codemirror/lang-vue'
import { setDiagnostics } from '@codemirror/lint'
import { Compartment, EditorState, Prec, Transaction } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'

import {
    basics,
    errorLines,
    flatBlocks,
    highlighting,
    setErrorLines,
    wrapping,
} from './editorExtensions'
import type { Problem } from './problems'

/** An editor for the files that the preview can run. */
const props = defineProps<{
    modelValue: string
    /** Name of the text field for screen readers. */
    label: string
    /** Text under the editor. Without it, the keys of the editor. A read-only one has none. */
    hint?: string
    /** Id of more text about the editor, which screen readers say after its name. */
    describedby?: string
    /** Those with a line are marked in the code. */
    problems: Problem[]
    readonly?: boolean
    /**
     * Name of the text that is open, whose ending gives the language. With another one the editor
     * starts afresh, and it brings back the history and the cursor of the first one when that is
     * opened again.
     */
    file: string
    /** Breaks long lines, for screens where the end of a line is out of reach. */
    wrap?: boolean
}>()

const emit = defineEmits<{
    'update:modelValue': [code: string]
    /** The reader pressed Ctrl+Enter or Ctrl+S, or the same with Cmd on a Mac. */
    run: []
}>()

const hintId = `code-editor-hint-${getCurrentInstance()!.uid}`
const host = ref<HTMLElement>()
const position = ref('')
let view: EditorView | undefined
const states = new Map<string, EditorState>()
const changing = new Compartment()

function runCode() {
    emit('run')
    return true
}

const changingExtensions = () => [
    // Not `editable`, which would take the focus and the cursor away too
    EditorState.readOnly.of(props.readonly),
    EditorView.contentAttributes.of({
        // It is a tab stop anyway, but tools that check a page don't know that
        tabindex: '0',
        'aria-label': props.label,
        'aria-describedby': [hintId, props.describedby].filter(Boolean).join(' '),
        'aria-readonly': String(props.readonly),
    }),
    props.wrap ? wrapping : [],
]

/**
 * It doesn't close tags. Beginners write the end tag too, and then have one too many, and for
 * the components of Buefy it works only sometimes.
 */
const vueFile = vue({ base: html({ autoCloseTags: false }) })

function language() {
    if (props.file.endsWith('.css')) return css()
    if (/\.([jt]s|json)$/.test(props.file))
        return javascript({ typescript: props.file.endsWith('.ts') })
    return [vueFile, flatBlocks]
}

let hasPressedEsc = false

/**
 * CodeMirror does this too, but for two seconds only, and not while text is selected or a list is
 * open. The line under the editor promises it always, and people who listen to the page or press
 * one key after the other need more time.
 */
function letTabLeave(view: EditorView) {
    hasPressedEsc = true
    view.setTabFocusMode(true)
    return false
}

const KEYS_BEFORE_TAB = ['Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta']

/**
 * After Esc, Tab indents again as soon as the reader goes on with the code. Ctrl+M, or Shift+Alt+M
 * on a Mac, is CodeMirror's own switch for Tab, and stays on until the reader turns it off.
 */
function letTabIndent(event: Event, view: EditorView) {
    if (!hasPressedEsc) return
    if (event instanceof KeyboardEvent && KEYS_BEFORE_TAB.includes(event.key)) return
    hasPressedEsc = false
    view.setTabFocusMode(false)
}

const createState = (doc: string) =>
    EditorState.create({
        doc,
        extensions: [
            // Before the default keys, where Ctrl+Enter adds a line
            Prec.highest(
                keymap.of([
                    { key: 'Mod-Enter', run: runCode },
                    { key: 'Mod-s', run: runCode, preventDefault: true },
                    { key: 'Escape', run: letTabLeave },
                ]),
            ),
            changing.of(changingExtensions()),
            EditorView.domEventObservers({
                blur: letTabIndent,
                keydown: letTabIndent,
                mousedown: letTabIndent,
            }),
            basics,
            keymap.of([indentWithTab]),
            indentUnit.of('    '),
            EditorState.tabSize.of(4),
            language(),
            highlighting,
            errorLines,
            EditorView.updateListener.of((update) => {
                if (update.docChanged) emit('update:modelValue', update.state.doc.toString())
                if (update.docChanged || update.selectionSet) showPosition()
            }),
        ],
    })

function showPosition() {
    const { doc, selection } = view!.state
    const line = doc.lineAt(selection.main.head)
    position.value = `Line ${line.number}, column ${selection.main.head - line.from + 1}`
}

function showProblems() {
    if (!view) return
    const { doc } = view.state
    const diagnostics = props.problems.flatMap(({ kind, message, line }) => {
        if (!line || line > doc.lines) return []
        const { from, to, text } = doc.line(line)
        const indent = text.length - text.trimStart().length
        const severity = kind === 'warning' ? ('warning' as const) : ('error' as const)
        return [{ from: from + indent, to, severity, message }]
    })
    view.dispatch(setDiagnostics(view.state, diagnostics), {
        effects: setErrorLines.of(diagnostics.map(({ from }) => doc.lineAt(from).from)),
    })
}

onMounted(() => {
    view = new EditorView({ state: createState(props.modelValue), parent: host.value! })
    showPosition()
    showProblems()
})

/** Keeps the cursor in view when the list of problems takes room from the editor. */
let lastHeight = 0
const observer = new ResizeObserver(() => {
    const { height, bottom } = view!.scrollDOM.getBoundingClientRect()
    const lost = lastHeight - height
    lastHeight = height
    if (lost <= 0 || !view!.hasFocus) return
    const { head } = view!.state.selection.main
    const cursor = view!.coordsAtPos(head)
    // Not if the reader has scrolled away from it
    if (!cursor || cursor.bottom <= bottom || cursor.top > bottom + lost) return
    view!.dispatch({ effects: EditorView.scrollIntoView(head, { yMargin: 24 }) })
})
onMounted(() => observer.observe(host.value!))
onBeforeUnmount(() => {
    observer.disconnect()
    view?.destroy()
})

watch(
    () => [props.modelValue, props.file, props.readonly, props.wrap, props.describedby] as const,
    ([code, file], [, lastFile]) => {
        if (!view) return
        if (file !== lastFile) {
            states.set(lastFile, view.state)
            view.setState(states.get(file) ?? createState(code))
            showPosition()
        }
        view.dispatch({ effects: changing.reconfigure(changingExtensions()) })
        if (code === view.state.doc.toString()) return
        // An edit and not a new state, so that Ctrl+Z brings the reader's own code back
        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: code },
            selection: { anchor: 0 },
            annotations: Transaction.userEvent.of('input.replace'),
        })
    },
)
watch(() => props.problems, showProblems)

/** Puts the cursor at the start of a line, for the list of problems. */
function goToLine(number: number) {
    if (!view || number > view.state.doc.lines) return
    const { from } = view.state.doc.line(number)
    view.dispatch({ selection: { anchor: from }, scrollIntoView: true })
    view.focus()
}

defineExpose({ goToLine, focus: () => view?.focus() })
</script>

<style scoped>
.code-editor {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
}
.code-editor-host {
    flex: 1;
    min-height: 0;
}
.code-editor-foot {
    display: flex;
    flex: none;
    gap: 1rem;
    padding: 0.25rem 0.875rem;
    border-top: 1px solid var(--bulma-border-weak);
    color: var(--color-text-muted);
    background: var(--bulma-scheme-main);
    font-size: var(--text-xs);
}
.code-editor-position {
    margin-left: auto;
    white-space: nowrap;
}
.code-editor-host :deep(.cm-editor) {
    height: 100%;
    color: var(--code-text);
    background: var(--code-bg);
    font-size: 0.8125rem;
}
.code-editor-host :deep(.cm-editor.cm-focused) {
    outline: 3px solid var(--color-link-text);
    outline-offset: -3px;
}
.code-editor-host :deep(.cm-scroller) {
    font-family: var(--font-mono);
    line-height: 1.65;
}
.code-editor-host :deep(.cm-content) {
    caret-color: var(--code-text);
}
.code-editor-host :deep(.cm-cursor) {
    border-left-color: var(--code-text);
}
.code-editor-host :deep(.cm-gutters) {
    border-right: 0;
    color: var(--code-comment);
    background: var(--code-bg);
}
.code-editor-host :deep(.cm-activeLine),
.code-editor-host :deep(.cm-activeLineGutter) {
    background: var(--color-border-subtle);
}
.code-editor-host :deep(.cm-error-line) {
    background: hsla(var(--bulma-danger-h), var(--bulma-danger-s), var(--bulma-danger-l), 0.14);
    box-shadow: inset 3px 0 0 var(--bulma-danger);
}
.code-editor-host :deep(.cm-editor .cm-selectionBackground),
.code-editor-host :deep(.cm-editor.cm-focused .cm-selectionBackground) {
    background: var(--color-border-strong) !important;
}
.code-editor-host :deep(.cm-panels),
.code-editor-host :deep(.cm-tooltip) {
    border-color: var(--bulma-border);
    color: var(--bulma-text);
    background: var(--bulma-scheme-main);
}
.code-editor-host :deep(.cm-foldPlaceholder) {
    border-color: var(--bulma-border);
    color: var(--code-comment);
    background: transparent;
}
/* iOS zooms in on a text field with small text */
@media (max-width: 768px) {
    .code-editor-host :deep(.cm-editor) {
        font-size: 1rem;
    }
}
</style>
