<template>
    <div class="content">
        <p>
            Delete three rows in the result. By the third, you press “Delete” without reading the
            question. A snackbar turns this around: the row goes at once, and a small message offers
            a way back.
        </p>

        <h2>Your task</h2>
        <p>Delete without a question, and show “Undo” for ten seconds.</p>
        <ol>
            <li>
                <p>Replace the imports from <code>'vue'</code> and <code>'buefy'</code>:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>Replace everything from <code>const dialog</code> to the end of the script:</p>
                <CodeView :code="shownCode" lang="typescript" expanded />
                <p>
                    A deleted row is only marked, so it comes back to its old place.
                    <code>computed</code> makes a list that Vue keeps up to date.
                </p>
            </li>
            <li>
                <p>Below it, add:</p>
                <CodeView :code="removeCode" lang="typescript" expanded />
                <p>
                    With <code>queue: false</code>, each row gets its own snackbar. A snackbar shows
                    its message as HTML too. <code>h</code> makes an element whose text stays text,
                    so a title can't run code.
                </p>
            </li>
            <li>
                <p>
                    In the template, give the table <code>:records="shown"</code> and the button
                    <code>@click="remove(row)"</code>.
                </p>
            </li>
            <li>
                <p>
                    The snackbar is at the end of the page, far from the row for people who use a
                    keyboard. Bring the focus to “Undo”. Add this at the end of <code>remove</code>:
                </p>
                <CodeView :code="focusCode" lang="typescript" expanded />
                <p>
                    After the <code>},</code> that closes <code>onAction</code>, send the focus back
                    when the snackbar closes:
                </p>
                <CodeView :code="closeCode" lang="typescript" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click the bin of the third row. It is gone at once, and a message with “Undo”
                appears.
            </LearnCheck>
            <LearnCheck> Click “Undo”. The row is back in the third place. </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until a bin has the focus, then <kbd>Enter</kbd>. “Undo” has
                the focus. Press <kbd>Enter</kbd> again: the row is back, and its bin has the focus.
            </LearnCheck>
            <LearnCheck>
                Delete a row and wait ten seconds. The message goes away by itself, and the bin of
                the next row has the focus.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a deleted row stays in the table, the table still has
                <code>:records="records"</code>.
            </p>
            <p>
                If “Undo” doesn't get the focus, check that <code>remove</code> starts with
                <code>async</code> and that <code>await nextTick()</code> is there. It waits until
                the snackbar is on the page.
            </p>
        </details>

        <h2>Before you use this in an app</h2>
        <p>
            Nothing here reaches a server. Send the real delete at the start of
            <code>onClose</code>, if the row is still in <code>deleted</code>. Somebody who closes
            the page before that keeps the row.
        </p>
        <p>
            Ten seconds are too short for some people. With <code>indefinite: true</code> and
            <code>cancelText: 'Close'</code>, the snackbar waits for an answer.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { computed, h, nextTick, ref } from 'vue'
import { BButton, useSnackbar } from 'buefy'`

const shownCode = `const snackbar = useSnackbar()

const deleted = ref<number[]>([])
const shown = computed(() =>
    records.value.filter(
        ({ id }) => !deleted.value.includes(id),
    ),
)`

const removeCode = `async function remove(row: Throwback) {
    deleted.value.push(row.id)

    let undo: HTMLElement | null = null
    snackbar.open({
        message: h(
            'div',
            { class: 'text' },
            \`Deleted “\${row.title}”\`,
        ),
        actionText: 'Undo',
        duration: 10000,
        queue: false,
        onAction: () => {
            deleted.value = deleted.value.filter(
                (id) => id !== row.id,
            )
        },
    })
}`

const focusCode = `await nextTick()
undo = document.querySelector('.snackbar .action button')
undo?.focus()`

const closeCode = `onClose: () => {
    if (document.activeElement !== undo) return
    table.value?.focusRow(row.id)
},`
</script>
