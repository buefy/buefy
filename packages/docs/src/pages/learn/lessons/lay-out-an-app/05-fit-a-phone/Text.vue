<template>
    <div class="content">
        <p>
            How many throwbacks are there, and which one is the oldest? You have to count and
            compare. Three boxes above the tabs could tell you, side by side on a wide screen and
            one below the other on a phone.
        </p>
        <p>
            Buefy has no component for that, because Bulma's
            <a href="https://bulma.io/documentation/columns/" target="_blank" rel="noopener"
                >columns</a
            >
            are enough. Everything inside <code>columns</code> stacks below 769 pixels.
        </p>

        <h2>Your task</h2>
        <p>Add three facts above the tabs, and hide a column of the table on a phone.</p>
        <ol>
            <li>
                <p>In <code>src/App.vue</code>, add this below the other imports:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>At the end of the script, work out the facts:</p>
                <CodeView :code="factsCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Show them above <code>&lt;b-tabs&gt;</code>:</p>
                <CodeView :code="boxesCode" expanded />
            </li>
            <li>
                <p>
                    On a phone, a <code>BTable</code> turns each row into a card on its own, with
                    the column's label beside each value. Four values make a long card. Open
                    <code>src/components/ThrowbackTable.vue</code> and add this to the
                    <code>&lt;b-table-column&gt;</code> with <code>label="Maintainer"</code>:
                </p>
                <CodeView :code="columnCode" expanded />
                <p>
                    One class is for the column's heading, the other for its cells. What they hide
                    is also gone for a screen reader, so hide only what people can do without, or
                    find elsewhere.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >The result is wide: “Throwbacks”, “Best rating” and “Oldest” are in a row above the
                tabs, with 5, 10 and 1987.</LearnCheck
            >
            <LearnCheck
                >Make the result narrow: zoom in with <kbd>Ctrl</kbd> and <kbd>+</kbd>, or make the
                window smaller. The boxes are one below the other.</LearnCheck
            >
            <LearnCheck
                >The result is still narrow: each row of the table is a card now, and none has a
                maintainer.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the boxes never get into a row, a class is missing. Each box needs its own
                <code>column</code> inside of <code>columns</code>:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <p>
            That's the whole frame: a bar with a user menu, a side menu that becomes a drawer, tabs,
            and a page that fits a phone. Put your own pages into it.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { records } from './data'`

const factsCode = `const facts = [
    { name: 'Throwbacks', value: records.length },
    { name: 'Best rating', value: Math.max(...records.map((r) => r.rating)) },
    { name: 'Oldest', value: Math.min(...records.map((r) => r.year)) },
]`

const boxesCode = `<div class="columns">
    <div v-for="{ name, value } in facts" :key="name" class="column">
        <div class="box">
            <p>{{ name }}</p>
            <p class="title is-4">{{ value }}</p>
        </div>
    </div>
</div>`

const columnCode = `header-class="is-hidden-mobile"
cell-class="is-hidden-mobile"`

const hintCode = `<div class="columns">
    <div v-for="{ name, value } in facts" :key="name" class="column">
        ...`
</script>
