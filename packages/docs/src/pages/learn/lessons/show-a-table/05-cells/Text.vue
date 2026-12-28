<template>
    <div class="content">
        <p>
            Click “Year”. Now good and bad ratings are mixed, and nothing makes the good ones stand
            out. The column itself says only 1991 or 1997, although the server knows the exact day.
        </p>
        <p>
            Both have the same fix. Whatever you write between the tags of a column is a slot, like
            <code>#empty</code>. So a cell can hold any text, HTML or component, and
            <code>row</code> hands you the record.
        </p>
        <h2>Your task</h2>
        <p>Show the rating as a colored tag, and the full date where the year was.</p>
        <ol>
            <li>
                <p>Add <code>BTag</code> to the import from <code>'buefy'</code>.</p>
            </li>
            <li>
                <p>
                    In <code>Throwback</code>, replace the <code>year</code> line with
                    <code>released: string</code>. This tells TypeScript, and so your editor, what a
                    record holds. <code>released</code> is the day the talk looks back to: the day
                    that its subject came out or happened.
                </p>
            </li>
            <li>
                <p>At the end of the script, add a function that picks the color:</p>
                <CodeView :code="typeCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    In the rating column, replace <code v-pre>{{ row.rating }}</code> with a tag:
                </p>
                <CodeView :code="tagCode" expanded />
                <p>
                    A rating from 7 up to 9 gets no type, so its tag stays gray. Notice that the
                    number is still there. Some people can't tell green from yellow, so the color
                    may only repeat what the cell already says.
                </p>
            </li>
            <li>
                <p>
                    The server sends dates like <code>1991-08-06</code>. Add this at the end of the
                    script:
                </p>
                <CodeView :code="dateCode" lang="typescript" expanded />
                <p>
                    <code>undefined</code> means “whatever language the browser is set to”.
                    <code>timeZone: 'UTC'</code> keeps the day that the server sent. Without it,
                    readers in the Americas see the day before.
                </p>
            </li>
            <li>
                <p>Replace the year column:</p>
                <CodeView :code="releasedCode" expanded />
                <p>
                    The cell now shows a long date, and sorting still works: Buefy sorts by
                    <code>field</code>, not by what you show.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>On the first page, ratings of 9 and more are green.</LearnCheck>
            <LearnCheck>Go to the last page. The ratings there are yellow.</LearnCheck>
            <LearnCheck
                >The dates name the month, such as “1 October 1997”, in your browser's
                language.</LearnCheck
            >
            <LearnCheck>Click “Released”. The oldest date comes first.</LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If every tag is gray, look for the colon in <code>:type</code>. Without it the tag
                gets the text <code>ratingType(row.rating)</code> and not what the function returns.
            </p>
            <p>
                If every date is in 1970, the slot still says <code>row.year</code>. Change it to
                <code>row.released</code>.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const typeCode = `function ratingType(rating: number) {
    if (rating >= 9) return 'is-success'
    if (rating < 7) return 'is-warning'
}`

const tagCode = `<b-tag :type="ratingType(row.rating)">{{ row.rating }}</b-tag>`

const dateCode = `const dateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeZone: 'UTC',
})`

const releasedCode = `<b-table-column
    v-slot="{ row }"
    field="released"
    label="Released"
    sortable>
    {{ dateFormat.format(new Date(row.released)) }}
</b-table-column>`
</script>
