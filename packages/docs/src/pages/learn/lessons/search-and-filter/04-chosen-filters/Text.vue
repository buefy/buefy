<template>
    <div class="content">
        <p>
            Search for “web”, and choose a day in “Until” that is before 1991. The table is empty.
            Now imagine that you come back after lunch: which of the four fields do you have to
            empty?
        </p>
        <p>A tag for each filter in use answers that, and its cross removes the filter.</p>

        <h2>Your task</h2>
        <p>Show a tag for each filter, and a button that clears all of them.</p>
        <ol>
            <li>
                <p>
                    Everything happens in <code>src/components/FilterBar.vue</code>. Replace the
                    imports:
                </p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>At the end of the script, list the filters:</p>
                <CodeView :code="chosenCode" lang="typescript" expanded />
                <p>
                    Each one has a name, a text and a function that empties it. The last line leaves
                    out those without a text. <code>trim</code> does the same for a search of only
                    spaces.
                </p>
            </li>
            <li>
                <p>Below the list, add:</p>
                <CodeView :code="removeCode" lang="typescript" expanded />
                <p>
                    A tag that is gone can't keep the focus. So <code>remove</code> moves it to the
                    next cross, or to the search box when no tag is left.
                </p>
            </li>
            <li>
                <p>
                    In the template, give the outer <code>&lt;div&gt;</code> <code>ref="bar"</code>.
                    After the <code>&lt;/div&gt;</code> that closes
                    <code>&lt;div class="columns"&gt;</code>, add:
                </p>
                <CodeView :code="tagsCode" expanded />
                <p>
                    A cross has no text, so <code>aria-close-label</code> gives it a name, such as
                    “Remove filter: Title”. A screen reader says it when the focus gets there, and
                    then the new count.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Search for “web” and for the maintainer “@re”. Two tags appear, “Title: web” and
                “Maintainer: @re”.
            </LearnCheck>
            <LearnCheck>
                Click the cross of “Title: web”. The search box is empty, and the other filter
                stays.
            </LearnCheck>
            <LearnCheck>
                Search for “web” again. Press <kbd>Tab</kbd> until the cross of a tag has the focus,
                then <kbd>Enter</kbd>. The other cross has the focus.
            </LearnCheck>
            <LearnCheck>
                Choose two filters and click “Clear all”. All fields are empty, all 60 throwbacks
                are back, and the cursor is in the search box.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the focus is lost after a click on a cross, check that <code>ref="bar"</code> is
                on the first <code>&lt;div&gt;</code> of the template.
            </p>
        </details>

        <p>
            That completes the filter bar: a search, suggestions, two dates and a list of what is in
            use. For data of your own, change the entries of <code>chosen</code> and the conditions
            in <code>found</code>.
            <router-link to="/documentation/start">Install Buefy</router-link> says how to get it
            into your app.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { computed, nextTick, ref } from 'vue'
import {
    BAutocomplete,
    BButton,
    BDatepicker,
    BField,
    BInput,
    BTag,
} from 'buefy'`

const chosenCode = `const chosen = computed(() =>
    [
        {
            name: 'Title',
            text: search.value.trim(),
            clear: () => (search.value = ''),
        },
        {
            name: 'Maintainer',
            text: maintainer.value.trim(),
            clear: () => (maintainer.value = ''),
        },
        {
            name: 'From',
            text: from.value?.toLocaleDateString(),
            clear: () => (from.value = null),
        },
        {
            name: 'Until',
            text: until.value?.toLocaleDateString(),
            clear: () => (until.value = null),
        },
    ].filter(({ text }) => text),
)`

const removeCode = `const bar = ref<HTMLElement>()

async function remove(filters: { clear: () => void }[]) {
    filters.forEach(({ clear }) => clear())
    await nextTick()
    const cross = bar.value?.querySelector<HTMLElement>(
        '.tag .delete',
    )
    const next = cross ?? bar.value?.querySelector('input')
    next?.focus()
}`

const tagsCode = `<div v-if="chosen.length" class="tags">
    <b-tag
        v-for="filter in chosen"
        :key="filter.name"
        size="is-medium"
        closable
        :aria-close-label="\`Remove filter: \${filter.name}\`"
        @close="remove([filter])">
        {{ filter.name }}: {{ filter.text }}
    </b-tag>
    <b-button class="mb-2" @click="remove(chosen)">
        Clear all
    </b-button>
</div>`
</script>
