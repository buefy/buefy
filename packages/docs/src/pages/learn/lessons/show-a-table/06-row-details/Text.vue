<template>
    <div class="content">
        <p>
            The table shows a title, a date and a rating. The server sends more for every talk: a
            summary, and the name of whoever maintains the entry. A summary is too long for a
            column, so it goes below the row, and a button in the row opens it.
        </p>
        <h2>Your task</h2>
        <p>Add a button to each title that shows the summary and the maintainer.</p>
        <ol>
            <li>
                <p>
                    In <code>Throwback</code>, add <code>summary: string</code> and
                    <code>maintainer: string</code>. This tells TypeScript, and so your editor, what
                    a record holds.
                </p>
            </li>
            <li>
                <p>Add these to the <code>&lt;b-table&gt;</code>:</p>
                <CodeView :code="detailedCode" expanded />
                <p>
                    <code>detailed</code> lets rows open, and Buefy remembers which ones by their
                    <code>id</code>. The last line hides the column with an arrow that Buefy would
                    add. That arrow works with the keyboard too, but it has no name that tells a
                    screen reader which row it opens. Your button will have one.
                </p>
            </li>
            <li>
                <p>
                    Say what an open row shows. Put this above <code>&lt;template #empty&gt;</code>:
                </p>
                <CodeView :code="detailCode" expanded />
            </li>
            <li>
                <p>Change the title column:</p>
                <CodeView :code="titleCode" expanded />
                <p>
                    The slot gives you more than the row: a function that opens and closes it, and
                    one that says whether it is open. The button has only an icon, so
                    <code>aria-label</code> gives it a name. The title is part of the name, because
                    ten buttons called “More” all sound the same. <code>aria-expanded</code> says
                    whether the row is open.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Click the plus in the first row. The summary and the maintainer appear below it,
                and the plus turns into a minus.</LearnCheck
            >
            <LearnCheck>Click the minus. The row closes.</LearnCheck>
            <LearnCheck
                >Press <kbd>Tab</kbd> until a plus has the focus, then <kbd>Enter</kbd>. That row
                opens.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a click does nothing, check that <code>detailed</code> is on the
                <code>&lt;b-table&gt;</code>.
            </p>
            <p>
                If the row opens but is empty, check that the template is called
                <code>#detail</code>, without “ed”.
            </p>
        </details>

        <p>
            Your table is done: it loads its records, sorts them, splits them into pages and opens
            the details. To use this table with your own data, change the address, the
            <code>Throwback</code> interface and the columns. The rest can stay. For your own app,
            <router-link to="/documentation/start">install Buefy</router-link> first.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const detailedCode = `detailed
detail-key="id"
:show-detail-icon="false"`

const detailCode = `<template #detail="{ row }">
    <p>{{ row.summary }}</p>
    <p>Maintained by {{ row.maintainer }}</p>
</template>`

const titleCode = `<b-table-column
    v-slot="{ row, toggleDetails, isActiveDetailRow }"
    label="Title">
    <b-button
        size="is-small"
        :icon-left="isActiveDetailRow(row) ? 'minus' : 'plus'"
        :aria-label="\`More about \${row.title}\`"
        :aria-expanded="isActiveDetailRow(row)"
        @click="toggleDetails(row)" />
    {{ row.title }}
</b-table-column>`
</script>
