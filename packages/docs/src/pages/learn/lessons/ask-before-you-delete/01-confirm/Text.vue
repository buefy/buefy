<template>
    <div class="content">
        <p>
            The table holds six throwbacks. They are talks from a made-up conference about the
            history of the web, and “Year” is the year that a talk looks back to. The rating is what
            the audience gave them, out of 10. The table is in a file of its own,
            <code>src/components/ThrowbackTable.vue</code>, and stays as it is.
        </p>
        <p>
            Nobody can delete a talk yet. A bin in each row would be quick to add, but one click on
            the wrong bin would cost somebody their data. So a dialog asks first.
        </p>

        <h2>Your task</h2>
        <p>Add a delete button to each row, and ask before it deletes.</p>
        <ol>
            <li>
                <p>Below the import from <code>'vue'</code>, add:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>Below the import of <code>throwbacks</code>, add the type of a row:</p>
                <CodeView :code="typeCode" lang="typescript" expanded />
            </li>
            <li>
                <p>At the end of the script, add:</p>
                <CodeView :code="askCode" lang="typescript" expanded />
                <p>
                    <code>onConfirm</code> runs only after “Delete”. <code>focusOn</code> puts the
                    focus on “Keep”, so a hasty <kbd>Enter</kbd> deletes nothing.
                    <code>ariaRole</code> and <code>ariaModal</code> tell screen readers that this
                    is a question, and that the page behind it has to wait.
                </p>
                <p>
                    Look at the square brackets around the message. Without them, Buefy shows it as
                    HTML, and a title that somebody typed could run code in your page. In the
                    brackets it stays plain text.
                </p>
            </li>
            <li>
                <p>Replace the <code>&lt;throwback-table&gt;</code>:</p>
                <CodeView :code="tableCode" expanded />
                <p>
                    The table puts <code>#actions</code> in a last column. The button has only an
                    icon, so <code>aria-label</code> gives it a name.
                </p>
            </li>
            <li>
                <p>
                    Since Buefy 3.6, the focus goes back to the button that opened a dialog when it
                    closes. After “Delete” that button is gone, and people who use a keyboard start
                    again at the top of the page. So send the focus to the table. Replace the
                    <code>onConfirm</code> line:
                </p>
                <CodeView :code="focusCode" lang="typescript" expanded />
                <p>The row is gone, so <code>focusRow</code> takes the next one.</p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click the bin of “Farewell to the &lt;blink&gt; Tag”. The dialog shows the whole
                title, with its “&lt;blink&gt;”. Choose “Keep”. The row is still there.
            </LearnCheck>
            <LearnCheck> Click a bin and choose “Delete”. That row is gone. </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until a bin has the focus, then <kbd>Enter</kbd>, then
                <kbd>Esc</kbd>. The row stays, and its bin has the focus again.
            </LearnCheck>
            <LearnCheck>
                Press <kbd>Enter</kbd>, <kbd>Tab</kbd> and <kbd>Enter</kbd>. The row is gone, and
                the bin of the next row has the focus.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the row goes and the focus goes with it, look for
                <code>ref="table"</code> on the table. It connects the table with
                <code>const table</code>.
            </p>
            <p>
                If “&lt;blink&gt;” is missing in the dialog, so are the square brackets around
                <code>message</code>.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { BButton, useDialog } from 'buefy'`

const typeCode = `import type { Throwback } from './data'`

const askCode = `const table = ref<InstanceType<typeof ThrowbackTable>>()
const dialog = useDialog()

function askToDelete(row: Throwback) {
    dialog.confirm({
        title: 'Delete this throwback?',
        message: [\`“\${row.title}” will be gone for good.\`],
        type: 'is-danger',
        confirmText: 'Delete',
        cancelText: 'Keep',
        focusOn: 'cancel',
        ariaRole: 'alertdialog',
        ariaModal: true,
        onConfirm: () => remove(row),
    })
}

function remove(row: Throwback) {
    records.value = records.value.filter(
        ({ id }) => id !== row.id,
    )
}`

const tableCode = `<throwback-table ref="table" :records="records">
    <template #actions="{ row }">
        <b-button
            icon-left="delete"
            :aria-label="\`Delete \${row.title}\`"
            @click="askToDelete(row)" />
    </template>
</throwback-table>`

const focusCode = `onConfirm: () => {
    remove(row)
    table.value?.focusRow(row.id)
},`
</script>
