<template>
    <div>
        <form class="try" aria-label="Try it: change the code of a button" @submit.prevent>
            <p class="try-head">App.vue</p>
            <!-- prettier-ignore -->
            <pre><code>&lt;b-button
    type="<select v-model="type" aria-label="type"><option v-for="name in TYPES" :key="name">{{ name }}</option></select>"
    icon-left="<select v-model="icon" aria-label="icon-left"><option v-for="name in ICONS" :key="name">{{ name }}</option></select>"
    :rounded="<select v-model="rounded" aria-label="rounded"><option>true</option><option>false</option></select>"&gt;
    <input v-model="text" type="text" aria-label="Text of the button" maxlength="24" autocomplete="off" spellcheck="false" />
&lt;/b-button&gt;</code></pre>
            <p class="try-head">Result</p>
            <div class="try-result is-app" inert aria-hidden="true">
                <b-button :type="type" :icon-left="icon" :rounded="isRounded">{{ text }}</b-button>
            </div>
            <output class="is-sr-only">
                The result is a {{ isRounded ? 'rounded ' : '' }}button of type {{ type }} with the
                icon {{ icon }} and the text {{ text }}.
            </output>
        </form>
        <p class="try-note">Change a value. A lesson works the same way, with the whole file.</p>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { BButton } from 'buefy'

/**
 * A line of code that readers can change without the editor, which would be far too large for the
 * start page. Everything but the text is a fixed choice, so there is nothing to compile.
 */
const TYPES = ['is-primary', 'is-success', 'is-danger', 'is-dark']
const ICONS = ['send', 'heart', 'check']

const type = ref('is-primary')
const icon = ref('send')
const rounded = ref('true')
const text = ref('Send feedback')
const isRounded = computed(() => rounded.value === 'true')
</script>

<style scoped>
.try {
    border: 1px solid var(--bulma-border);
    border-radius: var(--bulma-radius);
    background: var(--bulma-scheme-main);
}
.try-head {
    padding: 0.375rem 0.875rem;
    color: var(--color-text-muted);
    font-size: 0.875rem;
}
.try pre {
    padding: 0.875rem;
    border: solid var(--bulma-border-weak);
    border-width: 1px 0;
    border-radius: 0;
    color: var(--bulma-text);
    background: var(--code-bg);
    font-size: 0.875rem;
    line-height: 2;
    white-space: pre-wrap;
}
.try code {
    padding: 0;
    color: inherit;
    background: none;
    font-size: inherit;
}
.try :is(select, input) {
    max-width: 100%;
    min-height: 1.75rem;
    padding: 0.125rem 0.375rem;
    border: 1px solid var(--color-text-muted);
    border-radius: var(--bulma-radius-small);
    color: var(--code-string);
    background: var(--bulma-scheme-main);
    font: inherit;
    line-height: 1.5;
}
.try input {
    width: 14.5em;
    color: var(--bulma-text-strong);
}
.try-result {
    display: flex;
    align-items: center;
    min-height: 5.5rem;
    padding: 1.25rem 0.875rem;
    border-top: 1px solid var(--bulma-border-weak);
}
/* The reader's text can be longer than the room for it */
.try-result .button {
    max-width: 100%;
    height: auto;
    white-space: normal;
    overflow-wrap: anywhere;
}
.try-note {
    margin-top: 0.625rem;
    font-size: 0.875rem;
}
</style>
