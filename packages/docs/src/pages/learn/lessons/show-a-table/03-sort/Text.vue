<template>
    <div class="content">
        <p>
            Scroll through the 60 rows. Which talk did the audience like best, and which looks back
            the furthest? You would have to read every row to know. A click on a header should
            answer both.
        </p>
        <h2>Your task</h2>
        <p>Make the year and the rating sortable, and start with the best rating.</p>
        <ol>
            <li>
                <p>
                    Give the year column a <code>field</code> and <code>sortable</code>. Replace its
                    opening tag, from <code>&lt;b-table-column</code> to <code>&gt;</code>, with
                    this, and leave the rest of the column as it is:
                </p>
                <CodeView :code="yearCode" expanded />
                <p>
                    <code>field</code> is the name of the value in the record. The text in the cell
                    is for people, and Buefy sorts by the field. An arrow in the header shows the
                    order, and <code>aria-sort</code> on the header tells it to screen readers.
                </p>
            </li>
            <li>
                <p>Do the same for the rating column. Its field is <code>rating</code>.</p>
            </li>
            <li>
                <p>Choose the order at the start. Add this to the <code>&lt;b-table&gt;</code>:</p>
                <CodeView :code="sortCode" expanded />
                <p>
                    <code>desc</code> is short for descending: the highest comes first.
                    <code>asc</code>, ascending, is the other way round.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >The first row is “The Web Browser Wars Recap”, with a rating of 10.</LearnCheck
            >
            <LearnCheck>Click “Year”. The oldest record, from 1987, comes first.</LearnCheck>
            <LearnCheck>Click “Year” again. The newest record, from 2024, comes first.</LearnCheck>
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Rating” has the focus, then <kbd>Enter</kbd>. The table
                sorts by rating, with the lowest first. Press <kbd>Enter</kbd> again for the
                highest.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a click on a header does nothing, look at <code>field</code>. It must be spelled
                like the value in the record: <code>year</code>, not <code>Year</code>.
            </p>
            <p>
                If the order at the start is wrong, look for the colon in
                <code>:default-sort</code>. Without it Vue passes a text and not a list.
            </p>
        </details>

        <p>
            The best talk is on top now, with 59 rows below it. The next lesson splits them into
            pages.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const yearCode = `<b-table-column
    v-slot="{ row }"
    field="year"
    label="Year"
    numeric
    sortable>`

const sortCode = `:default-sort="['rating', 'desc']"`
</script>
