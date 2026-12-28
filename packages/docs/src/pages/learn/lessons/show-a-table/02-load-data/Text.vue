<template>
    <div class="content">
        <p>
            The table has five rows, and they come from a file in your project. Real records come
            from a server, which takes a moment and sometimes fails. The server of this track has 60
            throwbacks. Your table will load them, show that it is busy, and say so when it didn't
            work.
        </p>
        <h2>Your task</h2>
        <p>Load the records, and show when they are loading, missing or failed.</p>
        <ol>
            <li>
                <p>Replace the import from <code>'buefy'</code> with these two:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Replace the import of <code>records</code> with this:</p>
                <CodeView :code="loadCode" lang="typescript" expanded />
                <p>
                    <code>onMounted</code> runs <code>load</code> when the page is ready. If
                    anything goes wrong between <code>try</code> and <code>catch</code>, the code
                    after <code>catch</code> runs. The first line of <code>load</code> ignores a
                    second call while the first is still running.
                </p>
                <p>
                    You don't need <code>src/data.ts</code> any more. The next lesson leaves it out.
                </p>
            </li>
            <li>
                <p>
                    Give the <code>&lt;b-table&gt;</code> <code>:loading="isLoading"</code>. It lays
                    a spinner over the table.
                </p>
            </li>
            <li>
                <p>Below the last column, inside the table, add:</p>
                <CodeView :code="emptyCode" expanded />
                <p>
                    This is a slot: a place in a component that you fill. The table shows
                    <code>#empty</code> when it has no rows.
                </p>
            </li>
            <li>
                <p>Put the error above the table:</p>
                <CodeView :code="errorCode" expanded />
                <p>
                    <code>role="alert"</code> makes screen readers say the error, and say it again
                    whenever its text changes. Then add <code>v-else</code> to the
                    <code>&lt;b-table&gt;</code>, so that only one of the two shows.
                </p>
            </li>
            <li>
                <p>
                    When the rows arrive, “Try again” disappears, and the focus with it. Someone who
                    uses a keyboard would have to start again from the top of the page. Move the
                    focus to the title instead. Add this above <code>onMounted</code>:
                </p>
                <CodeView :code="retryCode" lang="typescript" expanded />
                <p>
                    Change the button to <code>@click="retry"</code>, and the title to this, so that
                    it can take the focus:
                </p>
                <CodeView :code="headingCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>For a moment you see a spinner, then the table has 60 rows.</LearnCheck>
            <LearnCheck
                >In the code, change <code>throwbacks.json</code> to <code>wrong.json</code>. The
                error appears in place of the table.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Try again” has the focus, then <kbd>Enter</kbd>. You
                see “Trying again…”, then the error returns.</LearnCheck
            >
            <LearnCheck>Change <code>wrong.json</code> back. The 60 rows return.</LearnCheck>
            <LearnCheck
                >Change <code>body.results</code> to <code>[]</code>. The table says “There are no
                throwbacks.” Then change it back.</LearnCheck
            >
            <LearnCheck
                >Change <code>!response.ok</code> to <code>!hasFailed.value</code>, so that only the
                first try fails. Press <kbd>Enter</kbd> on “Try again”. The rows appear, and a line
                around the title shows the focus. Then change the code back.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If Vue reports “v-else/v-else-if has no adjacent v-if or v-else-if”, something is
                between the notification and the table. Vue wants <code>v-else</code> right after
                the element with <code>v-if</code>. The table starts like this:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { onMounted, ref } from 'vue'
import { BButton, BNotification, BTable, BTableColumn } from 'buefy'`

const loadCode = `interface Throwback {
    id: number
    title: string
    year: number
    rating: number
}

const url = 'https://buefy.org/api/v1/throwbacks.json'
const records = ref<Throwback[]>([])
const isLoading = ref(false)
const hasFailed = ref(false)

async function load() {
    if (isLoading.value) return

    isLoading.value = true
    try {
        const response = await fetch(url)
        if (!response.ok) throw new Error('The server sent an error')
        const body = await response.json()
        records.value = body.results
        hasFailed.value = false
    } catch {
        hasFailed.value = true
    }
    isLoading.value = false
}

onMounted(load)`

const emptyCode = `<template #empty>
    {{ isLoading ? 'Loading…' : 'There are no throwbacks.' }}
</template>`

const errorCode = `<b-notification v-if="hasFailed" type="is-danger" :closable="false">
    <p class="mb-3" role="alert">
        {{
            isLoading
                ? 'Trying again…'
                : 'The throwbacks could not be loaded.'
        }}
    </p>
    <b-button :loading="isLoading" @click="load">Try again</b-button>
</b-notification>`

const retryCode = `const heading = ref<HTMLElement>()

async function retry() {
    await load()
    if (!hasFailed.value) heading.value?.focus()
}`

const headingCode = `<h1 ref="heading" class="title" tabindex="-1">Throwbacks</h1>`

const hintCode = `<b-table
    v-else
    :data="records"
    :loading="isLoading"
    :mobile-cards="false">`
</script>
