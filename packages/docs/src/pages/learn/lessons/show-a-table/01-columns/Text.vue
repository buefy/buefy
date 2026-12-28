<template>
    <div class="content">
        <p>
            The result shows a list of throwbacks. They are talks from a made-up conference about
            the history of the web: the year is the one a talk looks back to, and the rating is what
            the audience gave it, out of 10.
        </p>
        <p>
            The list is in <code>src/data.ts</code>, and <code>src/App.vue</code> imports it. The
            table works, but it is plain HTML, so nobody can sort it or page through it. Buefy's
            table can do both, and during this track yours will. It takes two components:
            <code>BTable</code> gets the list and makes a row for each record, and
            <code>BTableColumn</code> says what one column shows.
        </p>
        <h2>Your task</h2>
        <p>Replace the plain table with Buefy's.</p>
        <ol>
            <li>
                <p>Import the components at the top of the script in <code>src/App.vue</code>:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Replace the <code>&lt;table&gt;</code>, and everything in it, with this:</p>
                <CodeView :code="tableCode" expanded />
                <p>
                    <code>v-slot="{ row }"</code> gives you the record of the row that Buefy is
                    drawing. What you write between the tags goes into the cell.
                </p>
                <p>
                    On narrow screens Buefy turns each row into a card, which suits tables with many
                    columns. Three columns fit without that, so
                    <code>:mobile-cards="false"</code> keeps the table. To see the cards, remove it
                    for a moment and make the window narrow.
                </p>
            </li>
            <li>
                <p>
                    Below the title column, add one for the year and one for the rating. Both hold
                    numbers, so give them <code>numeric</code>. It puts the numbers at the right,
                    where they are easier to compare.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>The table has three headers and five rows.</LearnCheck>
            <LearnCheck>The years and the ratings stand at the right of their columns.</LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a new column has a header but empty cells, look between its tags. The name after
                <code>row.</code> must be spelled as in <code>src/data.ts</code>.
            </p>
            <p>
                A column with numbers looks like this. The rating column is the same with two words
                changed.
            </p>
            <CodeView :code="yearCode" expanded />
        </details>

        <p>
            What Buefy draws is still a real HTML table. A screen reader moves through it cell by
            cell and says the column's header each time, as it did with yours.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { BTable, BTableColumn } from 'buefy'`

const tableCode = `<b-table :data="records" :mobile-cards="false">
    <b-table-column v-slot="{ row }" label="Title">
        {{ row.title }}
    </b-table-column>
</b-table>`

const yearCode = `<b-table-column v-slot="{ row }" label="Year" numeric>
    {{ row.year }}
</b-table-column>`
</script>
