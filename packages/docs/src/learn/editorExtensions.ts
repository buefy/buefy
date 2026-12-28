import {
    autocompletion,
    closeBrackets,
    closeBracketsKeymap,
    completionKeymap,
} from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import {
    bracketMatching,
    foldGutter,
    foldKeymap,
    HighlightStyle,
    indentOnInput,
    indentService,
    syntaxHighlighting,
} from '@codemirror/language'
import { lintKeymap } from '@codemirror/lint'
import { EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state'
import type { Extension } from '@codemirror/state'
import {
    Decoration,
    drawSelection,
    dropCursor,
    EditorView,
    highlightActiveLine,
    highlightActiveLineGutter,
    highlightSpecialChars,
    keymap,
    lineNumbers,
    ViewPlugin,
} from '@codemirror/view'
import type { DecorationSet, ViewUpdate } from '@codemirror/view'
import { tags } from '@lezer/highlight'

/**
 * What people expect of an editor. This is the `basicSetup` of CodeMirror without its search,
 * which is large. The files are short, and the browser finds text in them too.
 */
export const basics: Extension = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter(),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    autocompletion(),
    highlightActiveLine(),
    keymap.of([
        ...closeBracketsKeymap,
        ...defaultKeymap,
        ...historyKeymap,
        ...foldKeymap,
        ...completionKeymap,
        ...lintKeymap,
    ]),
]

/**
 * Starts lines of a `<script>` or `<style>` at the edge, as in the lessons. The language of HTML
 * indents them like the content of any other tag.
 */
export const flatBlocks = indentService.of(({ state }, position) => {
    const { number } = state.doc.lineAt(position)
    let last = ''
    for (let i = number - 1; i > 0; i--) {
        const { text } = state.doc.line(i)
        last ||= text.trim() && text
        const [, isEnd, tag] = /^<(\/?)(script|style|template)\b/.exec(text) ?? []
        if (!tag) continue
        if (isEnd || tag === 'template') return undefined
        // Within something the language of the block knows best
        const isInside = /^\s/.test(last) || (last !== text && /([[({,:?&|=+]|=>)\s*$/.test(last))
        return isInside ? undefined : 0
    }
    return undefined
})

/** The colors are variables in `_tokens.scss`, so a change of the theme needs no new editor. */
export const highlighting = syntaxHighlighting(
    HighlightStyle.define([
        { tag: [tags.keyword, tags.modifier, tags.bool, tags.null], color: 'var(--code-keyword)' },
        { tag: [tags.tagName, tags.angleBracket], color: 'var(--code-tag)' },
        { tag: [tags.string, tags.attributeValue, tags.regexp], color: 'var(--code-string)' },
        { tag: [tags.attributeName, tags.number, tags.typeName], color: 'var(--code-attr)' },
        { tag: tags.comment, color: 'var(--code-comment)' },
    ]),
)

/** Sets the positions of the lines that are marked as wrong. */
export const setErrorLines = StateEffect.define<number[]>()

/** A bar and a color for the whole line, so that it shows without its underline too. */
export const errorLines = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(lines, transaction) {
        lines = lines.map(transaction.changes)
        for (const effect of transaction.effects) {
            if (!effect.is(setErrorLines)) continue
            const positions = [...new Set(effect.value)].sort((a, b) => a - b)
            const line = Decoration.line({ class: 'cm-error-line' })
            lines = Decoration.set(positions.map((position) => line.range(position)))
        }
        return lines
    },
    provide: (field) => EditorView.decorations.from(field),
})

/** Lines that wrap go on two columns to the right of where they start, not at the edge. */
function indentWrappedLines(view: EditorView): DecorationSet {
    const builder = new RangeSetBuilder<Decoration>()
    for (const { from, to } of view.visibleRanges) {
        for (let position = from; position <= to;) {
            const line = view.state.doc.lineAt(position)
            const start = line.text.length - line.text.trimStart().length
            const columns = `${start + 2}ch`
            const style = `padding-left: calc(${columns} + 6px); text-indent: -${columns}`
            builder.add(line.from, line.from, Decoration.line({ attributes: { style } }))
            position = line.to + 1
        }
    }
    return builder.finish()
}

export const wrapping: Extension = [
    EditorView.lineWrapping,
    ViewPlugin.fromClass(
        class {
            decorations: DecorationSet
            constructor(view: EditorView) {
                this.decorations = indentWrappedLines(view)
            }
            update({ docChanged, viewportChanged, view }: ViewUpdate) {
                if (docChanged || viewportChanged) this.decorations = indentWrappedLines(view)
            }
        },
        { decorations: ({ decorations }) => decorations },
    ),
]
