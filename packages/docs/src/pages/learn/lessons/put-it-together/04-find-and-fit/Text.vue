<template>
    <div class="content">
        <p>Make the window narrow: the table has already turned into cards.</p>
        <p>
            What's missing is a way to find one person among eighty, a button big enough for a
            thumb, and a dark page for nights in the studio.
        </p>
        <h2>Your task</h2>
        <p>Add a search box and a theme switcher, and make the page fit a phone.</p>
        <ul>
            <li>
                “Search by name” is above the table and filters while you type. Capital letters make
                no difference.
            </li>
            <li>
                A line below it counts, such as “3 of 8 people”. A screen reader reads out every
                change.
            </li>
            <li>
                When nobody has that name, the table says so. An empty crew still has its own text.
            </li>
            <li>After you add somebody, the search is empty again.</li>
            <li>
                “Add somebody” is beside the search box. On a phone it's below and as wide as the
                page.
            </li>
            <li>The theme switcher is in the blue header.</li>
        </ul>
        <LearnChecks>
            <LearnCheck
                >Type <code>an</code> in the search box. Joan Okafor, Mariana Duarte and Hannah
                Lindqvist are left, and the line says “3 of 8 people”.</LearnCheck
            >
            <LearnCheck
                >Remove Joan Okafor, then search for <code>joan</code>. The table says that nobody
                has that name.</LearnCheck
            >
            <LearnCheck
                >Add somebody now. The search box is empty, and the new row is there.</LearnCheck
            >
            <LearnCheck
                >Find the line that counts in your code. It has <code>role="status"</code>. Without
                it the page looks the same, but a screen reader stays silent.</LearnCheck
            >
            <LearnCheck
                >Zoom in with <kbd>Ctrl</kbd> and <kbd>+</kbd>, or make the window narrow. “Add
                somebody” is as wide as the search box.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until the theme switcher has the focus, then use the arrow
                keys. Only the result turns dark.</LearnCheck
            >
        </LearnChecks>
        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If Joan Okafor comes back with the search, you filter all members. Filter
                <code>present</code> instead. The rest is in
                <router-link :to="{ name: 'learn/search-and-filter/search-box' }"
                    >A search box</router-link
                >.
            </p>
            <p>
                The button needs <code>expanded</code> and Bulma's
                <code>column is-narrow</code> around it.
            </p>
        </details>
        <p>
            That's the whole app, in under 300 lines: a table, a form, a question, an undo and a
            search. Put your own people in <code>data.ts</code>, and your team has its page.
        </p>
    </div>
</template>

<script setup lang="ts">
import { LearnCheck, LearnChecks } from '@/learn/checks'
</script>
