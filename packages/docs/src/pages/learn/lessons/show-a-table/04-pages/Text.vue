<template>
    <div class="content">
        <p>
            Scroll to the bottom of the result. It takes a while, because 60 rows make a long page,
            and on a phone a very long one. Ten rows at a time are enough, as long as people can ask
            for more.
        </p>
        <h2>Your task</h2>
        <p>Split the table into pages, and let people choose how long a page is.</p>
        <ol>
            <li>
                <p>
                    Add <code>BField</code> and <code>BSelect</code> to the import from
                    <code>'buefy'</code>.
                </p>
            </li>
            <li>
                <p>Below <code>hasFailed</code>, add the number of rows:</p>
                <CodeView :code="perPageCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Add these to the <code>&lt;b-table&gt;</code>:</p>
                <CodeView :code="pagesCode" expanded />
                <p>
                    The first two make the pages. The page buttons show only numbers and arrows, so
                    the four labels give them names that a screen reader can say, such as “Page 2”.
                    Sorting still covers all 60 records, not only the page you see.
                </p>
            </li>
            <li>
                <p>Below the page's title, add a select:</p>
                <CodeView :code="selectCode" expanded />
                <p>
                    The colon in <code>:value</code> makes 10 a number. Without it, it would be a
                    text.
                </p>
            </li>
            <li>
                <p>Add options for 20 and 50.</p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>The table has ten rows, and the last page button is 6.</LearnCheck>
            <LearnCheck
                >Press <kbd>Tab</kbd> until the button 2 has the focus, then <kbd>Enter</kbd>. The
                first row now has a rating of 9.</LearnCheck
            >
            <LearnCheck>Choose 20 rows on a page. The last page button is 3.</LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the table says that there are no throwbacks, look for the colon in
                <code>:per-page="perPage"</code>.
            </p>
            <p>
                If you get the error “v-else/v-else-if has no adjacent v-if or v-else-if”, something
                is between the notification and the table. The select belongs above both.
            </p>
        </details>

        <h2>When the server has thousands of rows</h2>
        <p>
            The data here is one file, so the server can only send all 60 records at once, and the
            browser sorts and pages them. With thousands of records, let the server do both. Use
            <code>backend-pagination</code> with <code>total</code> and the
            <code>page-change</code> event, and <code>backend-sorting</code> with the
            <code>sort</code> event. The
            <router-link to="/documentation/table">Table page</router-link> has an example, “Async
            data”.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const perPageCode = `const perPage = ref(10)`

const pagesCode = `paginated
:per-page="perPage"
aria-pagination-label="Pages of the table"
aria-previous-label="Previous page"
aria-next-label="Next page"
aria-page-label="Page"`

const selectCode = `<b-field label="Rows on a page" label-for="per-page">
    <b-select id="per-page" v-model="perPage">
        <option :value="10">10</option>
    </b-select>
</b-field>`
</script>
