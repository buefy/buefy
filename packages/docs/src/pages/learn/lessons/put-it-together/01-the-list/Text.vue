<template>
    <div class="content">
        <p>
            Eight names, and that's all this page tells you. Radio Saltmarsh is a made-up station,
            run by volunteers. People who read its crew list want to know who does what, how to
            reach them and how long they've been around.
        </p>
        <p>
            This track has no steps. You get a brief, and how you build it is up to you. If the
            checks work, your code is right, even when it looks different from the solution.
        </p>
        <h2>Your task</h2>
        <p>Turn the list in <code>src/App.vue</code> into a table.</p>
        <ul>
            <li>
                Each row has the name with the email address below it, the role, and the day that
                person joined. It's all in <code>src/data.ts</code>.
            </li>
            <li>
                The role is a colored tag. Hosts, producers and engineers each have their own color.
            </li>
            <li>
                The data says <code>2016-09-12</code>. The table writes the date out, in the
                reader's language, and it's the same day for readers all over the world.
            </li>
            <li>
                You can sort by name and by the day people joined. At first, the person who has been
                there longest is at the top.
            </li>
            <li>When nobody is on the list, the table says so in a friendly way.</li>
        </ul>
        <LearnChecks>
            <LearnCheck
                >The table has eight rows. The first is Piotr Wilk, who joined in September
                2016.</LearnCheck
            >
            <LearnCheck>The tags have three colors, and each one still says the role.</LearnCheck>
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Name” has the focus, then <kbd>Enter</kbd>. Hannah
                Lindqvist moves to the top. Click “Joined”, and Piotr Wilk is back
                there.</LearnCheck
            >
            <LearnCheck
                >In your <code>timeZone</code>, change <code>UTC</code> to
                <code>America/New_York</code>. Every date is a day early. Without a
                <code>timeZone</code>, that's what people in New York would see. Then change it
                back. Did you solve it another way? Then tick this check without trying
                it.</LearnCheck
            >
            <LearnCheck
                >Change <code>(crew)</code> to <code>([])</code>. Your text for an empty list
                appears. Then change it back.</LearnCheck
            >
        </LearnChecks>
        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                No <code>timeZone</code> to change? JavaScript reads <code>2016-09-12</code> as
                midnight in UTC, and in New York that's still the evening before. One way to fix
                that is to give the formatter <code>timeZone: 'UTC'</code>.
            </p>
            <p>
                <router-link :to="{ name: 'learn/show-a-table/cells' }"
                    >A cell of your own</router-link
                >
                has the dates and the tags,
                <router-link :to="{ name: 'learn/show-a-table/sort' }"
                    >Sort by a column</router-link
                >
                the sorting, and
                <router-link :to="{ name: 'learn/show-a-table/load-data' }"
                    >Data from a server</router-link
                >
                the text for an empty table. One object is enough for the three colors:
            </p>
            <CodeView :code="hintCode" lang="typescript" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const hintCode = `const roleTypes: Record<string, string> = {
    Host: 'is-info',
    Producer: 'is-success',
    Engineer: 'is-warning',
}`
</script>
