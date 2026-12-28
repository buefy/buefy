<template>
    <div class="content">
        <p>
            Look at the bar above the table. It takes a lot of room, and “Add” and “Clear” look
            equally important.
        </p>
        <p>
            You don't need CSS for that. Most Buefy components know the same props:
            <code>size</code>, <code>type</code> for the color, and for some a shape such as
            <code>rounded</code>.
        </p>

        <h2>Your task</h2>
        <p>Make the bar smaller, and show which button matters most.</p>
        <ol>
            <li>
                <p>
                    In <code>src/App.vue</code>, add <code>size="is-small"</code> to the
                    <code>&lt;b-input&gt;</code>, to the <code>&lt;b-select&gt;</code> and to both
                    <code>&lt;b-button&gt;</code>.
                </p>
                <p>
                    There are also <code>is-medium</code> and <code>is-large</code>. Small ones are
                    for a mouse and little room. Fingers need more: a target should be at least 24
                    pixels wide and high, and 44 are better.
                </p>
            </li>
            <li>
                <p>
                    Add <code>rounded</code> to the <code>&lt;b-input&gt;</code>. Many people know a
                    round field as a search.
                </p>
            </li>
            <li>
                <p>
                    Add <code>outlined</code> to the button “Clear”. One filled button in a group
                    stands out. If all are filled, none does.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >The bar is lower than before, and its four controls have the same height. Only the
                search has round ends.</LearnCheck
            >
            <LearnCheck
                >“Add” is filled and “Clear” has only a line around it. You could tell them apart
                without any color.</LearnCheck
            >
            <LearnCheck
                >Type <kbd>web</kbd> in the search: two throwbacks are left. Press
                <kbd>Tab</kbd> until “Clear” has the focus, then <kbd>Enter</kbd>. All five are
                back.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If one control is higher than the others, its <code>size</code> is missing. The two
                buttons look like this afterwards:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <p>
            Did you see the line “Throwbacks: 2” while you searched? It has
            <code>role="status"</code>, so a screen reader says how many are left as you type.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const hintCode = `<b-button type="is-primary" size="is-small" @click="add">
    Add
</b-button>
<b-button
    type="is-primary"
    size="is-small"
    outlined
    @click="clear">
    Clear
</b-button>`
</script>
