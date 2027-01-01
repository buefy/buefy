<template>
    <component
        :is="editor"
        v-if="editor"
        ref="instance"
        v-bind="$attrs"
        :model-value="modelValue"
        :label="label"
        :file="file"
        :problems="problems"
        @update:model-value="$emit('update:modelValue', $event)"
        @run="$emit('run')" />
    <div v-else class="editor-pane">
        <div ref="text" class="editor-pane-code" tabindex="0" role="region" :aria-label="label">
            <pre
                :key="`${file}:${modelValue}`"
                v-memo="[file, modelValue]"
                v-highlight><code :class="language">{{
                modelValue
            }}</code></pre>
        </div>
        <p class="editor-pane-foot">
            <template v-if="hasFailed">
                The editor could not load. Check your connection.
                <button type="button" @click="load">Try again</button>
            </template>
            <template v-else>Loading the editor… You can read the code already.</template>
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'

import type CodeEditor from './CodeEditor.vue'
import { vHighlight } from './docs'
import type { Problem } from './problems'

/**
 * Shows the code as text until the editor, which is large, has loaded. It takes all attributes
 * of `CodeEditor` too.
 *
 * The template needs `v-memo`, because `v-highlight` can't color the same element twice.
 */
const props = defineProps<{
    modelValue: string
    label: string
    file: string
    problems: Problem[]
    /** Loads the editor as soon as this is `true`. */
    isWanted: boolean
}>()
defineEmits<{ 'update:modelValue': [code: string]; run: [] }>()
defineOptions({ inheritAttrs: false })

const editor = shallowRef<typeof CodeEditor>()
const instance = ref<InstanceType<typeof CodeEditor>>()
const text = ref<HTMLElement>()
const hasFailed = ref(false)
const language = computed(() => {
    const ending = props.file.slice(props.file.lastIndexOf('.') + 1)
    return { ts: 'typescript', js: 'javascript', css: 'css', json: 'json' }[ending] ?? 'html'
})

async function load() {
    hasFailed.value = false
    try {
        const loaded = (await import('./CodeEditor.vue')).default
        const hasFocus = !!text.value && text.value === document.activeElement
        editor.value = loaded
        await nextTick()
        // Otherwise the focus goes with the text
        if (hasFocus) instance.value?.focus()
    } catch (error) {
        console.error(error)
        hasFailed.value = true
    }
}
watch(
    () => props.isWanted,
    (isWanted) => isWanted && load(),
    { immediate: true },
)

defineExpose({
    goToLine: (line: number) => instance.value?.goToLine(line),
    focus: () => (instance.value ?? text.value)?.focus(),
})
</script>

<style scoped>
/* The same sizes as in the editor, so that nothing jumps when it takes over */
.editor-pane {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
}
.editor-pane-code {
    flex: 1;
    min-height: 0;
    overflow: auto;
    background: var(--code-bg);
}
.editor-pane pre {
    padding: 4px 0 4px 3.25rem;
    color: var(--code-text);
    background: none;
    font-size: 0.8125rem;
    line-height: 1.65;
}
.editor-pane code {
    padding: 0;
    color: inherit;
    background: none;
    font-family: var(--font-mono);
}
.editor-pane-foot {
    flex: none;
    padding: 0.25rem 0.875rem;
    border-top: 1px solid var(--bulma-border-weak);
    color: var(--color-text-muted);
    background: var(--bulma-scheme-main);
    font-size: var(--text-xs);
}
.editor-pane-foot button {
    color: var(--color-link-text);
    text-decoration: underline;
    cursor: pointer;
}
@media (max-width: 768px) {
    .editor-pane pre {
        font-size: 1rem;
        white-space: pre-wrap;
    }
}
</style>
