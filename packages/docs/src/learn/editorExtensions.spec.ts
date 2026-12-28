import { html } from '@codemirror/lang-html'
import { vue } from '@codemirror/lang-vue'
import { ensureSyntaxTree, getIndentation, indentUnit } from '@codemirror/language'
import { EditorState } from '@codemirror/state'
import { expect, it } from 'vitest'

import { flatBlocks } from './editorExtensions'

/** Columns of a line after this text. */
function indentAfter(doc: string) {
    const extensions = [vue({ base: html() }), flatBlocks, indentUnit.of('    ')]
    const state = EditorState.create({ doc: `${doc}\n`, extensions })
    // the editor reads code for only a few milliseconds at once, which isn't enough on a busy computer
    ensureSyntaxTree(state, state.doc.length, 10_000)
    return getIndentation(state.update({}).state, doc.length + 1)
}

it.each([
    ['<script setup lang="ts">', 0],
    ["<script setup>\nimport { ref } from 'vue'", 0],
    ["<script setup>\nimport { ref } from 'vue'\n", 0],
    ['<script setup>\nfunction a() {', 4],
    ['<script setup>\nfunction a() {\n    b()', 4],
    ['<style scoped>\np {', 4],
    ['<style scoped>\np {\n}', 0],
    ['<script>\n</script>\n\n<template>', 4],
])('indents what follows %j', (doc, columns) => {
    expect(indentAfter(doc)).toBe(columns)
})
