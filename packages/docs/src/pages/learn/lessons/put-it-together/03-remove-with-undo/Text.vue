<template>
    <div class="content">
        <p>Keiko Mori is moving away, and the page can't take anybody off the list.</p>
        <p>
            Removing somebody from the crew also takes away their key to the studio, so the page
            should ask first. And because people answer “yes” without reading, it should offer a way
            back afterwards. Most pages need only one of the two.
        </p>
        <h2>Your task</h2>
        <p>Give each row a button that removes the person.</p>
        <ul>
            <li>
                The button shows only a bin. A screen reader says whom it removes, for example
                “Remove Keiko Mori”.
            </li>
            <li>
                Before anything happens, a dialog asks.
                <code>src/composables/useConfirm.ts</code> is there for that: call
                <code>useConfirm()</code> once in the script, and what you get back is a function.
                Give it your question and <code>await</code> the answer, <code>true</code> or
                <code>false</code>.
            </li>
            <li>
                Then a snackbar offers “Undo” for ten seconds, one for each person you remove. It
                puts the row back where it was, not at the end.
            </li>
            <li>
                The focus never gets lost. It goes to “Undo”, and from there back to the row, or to
                “Add somebody” when the row is gone.
            </li>
        </ul>
        <LearnChecks>
            <LearnCheck
                >Press the bin of Keiko Mori, then <kbd>Esc</kbd>. The row is still there, and its
                bin has the focus.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Enter</kbd> and choose “Remove”. The row is gone, and “Undo” has the
                focus.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Enter</kbd>. Keiko Mori is back above Meera Iyer, who joined on the same
                day, and the bin has the focus again.</LearnCheck
            >
            <LearnCheck
                >Remove Joan Okafor and right after that Meera Iyer. You see two messages. Press
                “Undo” in the one about Joan Okafor: that row comes back, and Meera Iyer stays
                away.</LearnCheck
            >
        </LearnChecks>
        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Is Keiko Mori below Meera Iyer after “Undo”? Then don't take anybody out of the
                list. Remember who was removed, and leave them out when you show it. Undo then only
                takes the <code>id</code> out of <code>removed</code>:
            </p>
            <CodeView :code="hintCode" lang="typescript" expanded />
            <p>
                If the second message replaces the first, the snackbar needs
                <code>queue: false</code>.
            </p>
            <p>
                <router-link :to="{ name: 'learn/ask-before-you-delete/undo' }"
                    >Undo instead of asking</router-link
                >
                does the same, with the focus. To find a row's button again, give it an
                <code>id</code> with the person's <code>id</code> in it.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const hintCode = `const removed = ref<number[]>([])
const present = computed(() =>
    members.value.filter(({ id }) => !removed.value.includes(id)),
)`
</script>
