<template>
    <div class="content">
        <p>
            Try to find every title with the word “web” in this table. It has six pages with 60
            throwbacks. They are talks from a made-up conference about the history of the web. Each
            has a maintainer, and the date under “Released” is the one that the talk looks back to.
        </p>
        <p>A search box does it in three letters, and the table can follow while you type.</p>

        <h2>Your task</h2>
        <p>
            Search in the titles, and say how many rows are left. The box goes into a file of its
            own, <code>src/components/FilterBar.vue</code>, and each lesson of this track adds
            something to it.
        </p>
        <ol>
            <li>
                <p>
                    In <code>src/components/FilterBar.vue</code>, replace the comment in the script:
                </p>
                <CodeView :code="barCode" lang="typescript" expanded />
                <p>
                    <code>defineModel</code> makes a value that this component shares with the app.
                    When one of them changes it, the other sees it.
                </p>
            </li>
            <li>
                <p>Replace the comment in the template:</p>
                <CodeView :code="fieldCode" expanded />
            </li>
            <li>
                <p>Now open <code>src/App.vue</code>. At the top of the script, add:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>At the end of the script, add:</p>
                <CodeView :code="foundCode" lang="typescript" expanded />
                <p>
                    <code>computed</code> makes a list that Vue keeps up to date. The records
                    themselves never change, so all of them can come back.
                </p>
            </li>
            <li>
                <p>Replace the <code>&lt;throwback-table&gt;</code>:</p>
                <CodeView :code="tableCode" expanded />
                <p>
                    <code>v-model:search</code> connects your <code>search</code> with the one in
                    the filter bar. People who can't see the table shrink need to hear it.
                    <code>role="status"</code> makes screen readers say the count each time it
                    changes, without moving the focus.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Type “web” in the search box. Only titles with “web” are left, and the line above
                the table says “13 of 60 throwbacks”.
            </LearnCheck>
            <LearnCheck> Type “xyz”. The table says that nothing matches. </LearnCheck>
            <LearnCheck> Empty the search box. All 60 are back. </LearnCheck>
            <LearnCheck>
                Go to the last page of the table with the keyboard, then search for “web”. The table
                is back on its first page.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the count changes but the table doesn't, the table still has
                <code>:records="throwbacks"</code>.
            </p>
        </details>

        <p>
            This works because all 60 records are in the browser. With thousands of them, let the
            server search, and wait until people stop typing before you ask it.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const barCode = `import { BField, BInput } from 'buefy'

const search = defineModel<string>('search', {
    required: true,
})`

const fieldCode = `<b-field class="column" label="Title">
    <b-input
        v-model="search"
        type="search"
        icon="magnify" />
</b-field>`

const importCode = `import { computed, ref } from 'vue'

import FilterBar from './components/FilterBar.vue'`

const foundCode = `const search = ref('')

const contains = (text: string, part: string) =>
    text.toLowerCase().includes(part.trim().toLowerCase())

const found = computed(() =>
    throwbacks.filter((row) =>
        contains(row.title, search.value),
    ),
)`

const tableCode = `<filter-bar v-model:search="search" />

<p class="my-4" role="status">
    {{ found.length }} of {{ throwbacks.length }} throwbacks
</p>

<throwback-table :records="found" />`
</script>
