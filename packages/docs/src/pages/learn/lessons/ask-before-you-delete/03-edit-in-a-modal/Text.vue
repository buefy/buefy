<template>
    <div class="content">
        <p>
            Look for a way to fix a typo in one of the titles. There is none: each row has a bin,
            and that's all. A form on another page would do, but people would lose their place in
            the table.
        </p>
        <p>
            A modal opens on top of the page instead. Its form is in a file of its own,
            <code>src/components/EditForm.vue</code>. It gets the row in the
            <code>record</code> prop, and answers with the <code>save</code> or
            <code>cancel</code> event.
        </p>

        <h2>Your task</h2>
        <p>Open a modal from each row, and change the title and the year in it.</p>
        <ol>
            <li>
                <p>Replace the import from <code>'buefy'</code> with these two:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>At the end of the script, add:</p>
                <CodeView :code="editCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Above the delete button, add:</p>
                <CodeView :code="buttonCode" expanded />
            </li>
            <li>
                <p>Below the table, add the modal:</p>
                <CodeView :code="modalCode" expanded />
                <p>
                    <code>v-model</code> opens and closes it. Screen readers say the
                    <code>aria-label</code> when it opens, and <code>aria-modal</code> tells them to
                    leave out the page behind it. <code>@after-leave</code> runs after it has
                    closed, for whatever reason, and sends the focus back to the row.
                </p>
                <p>If the modal has too little room, enlarge the result.</p>
            </li>
            <li>
                <p>
                    Now open <code>src/components/EditForm.vue</code>. Add these at the top of the
                    script:
                </p>
                <CodeView :code="formImportCode" lang="typescript" expanded />
                <p>Add this at its end:</p>
                <CodeView :code="copyCode" lang="typescript" expanded />
                <p>
                    <code>title</code> and <code>year</code> are copies, so the row changes only
                    when you save. The modal removes the form when it closes, and the next one
                    starts with fresh copies. The last line puts the focus in the first field.
                </p>
            </li>
            <li>
                <p>Replace the <code>&lt;form&gt;</code>:</p>
                <CodeView :code="formCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click a pencil, change the title and press <kbd>Enter</kbd>. The row has the new
                title.
            </LearnCheck>
            <LearnCheck>
                Click a pencil, change the year and click “Cancel”. The row is as it was. Open it
                again: the form has the old year too.
            </LearnCheck>
            <LearnCheck>
                Open the modal and press <kbd>Tab</kbd> many times. The focus stays in the modal.
            </LearnCheck>
            <LearnCheck>
                Press <kbd>Esc</kbd>. The modal closes, and the pencil that opened it has the focus.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If “Save” does nothing, look for <code>native-type="submit"</code>. If the page
                loads again, look for <code>.prevent</code>.
            </p>
        </details>

        <p>
            Saving takes no time here and never fails. A server isn't like that, and the next lesson
            deals with it.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { BButton, BModal, useSnackbar } from 'buefy'

import EditForm from './components/EditForm.vue'`

const editCode = `const edited = ref<Throwback>()
const isEditing = ref(false)

function edit(row: Throwback) {
    edited.value = row
    isEditing.value = true
}

function save(changes: Partial<Throwback>) {
    records.value = records.value.map((record) =>
        record.id === edited.value?.id
            ? { ...record, ...changes }
            : record,
    )
    isEditing.value = false
}`

const buttonCode = `<b-button
    icon-left="pencil"
    :aria-label="\`Edit \${row.title}\`"
    @click="edit(row)" />`

const modalCode = `<b-modal
    v-model="isEditing"
    :width="480"
    :auto-focus="false"
    aria-role="dialog"
    aria-modal
    aria-label="Edit the throwback"
    close-button-aria-label="Close"
    @after-leave="table?.focusRow(edited?.id)">
    <edit-form
        v-if="edited"
        :record="edited"
        @save="save"
        @cancel="isEditing = false" />
</b-modal>`

const formImportCode = `import { onMounted, ref } from 'vue'
import {
    BButton,
    BField,
    BInput,
    BNumberinput,
} from 'buefy'`

const copyCode = `const title = ref(props.record.title)
const year = ref(props.record.year)

const titleInput = ref<InstanceType<typeof BInput>>()
onMounted(() => titleInput.value?.focus())`

const formCode = `<form
    class="box"
    @submit.prevent="emit('save', { title, year })">
    <h2 class="title is-4">Edit the throwback</h2>

    <b-field label="Title">
        <b-input
            ref="titleInput"
            v-model="title"
            required />
    </b-field>
    <b-field label="Year">
        <b-numberinput
            v-model="year"
            required
            aria-minus-label="One year earlier"
            aria-plus-label="One year later" />
    </b-field>

    <div class="buttons">
        <b-button native-type="submit" type="is-primary">
            Save
        </b-button>
        <b-button @click="emit('cancel')">Cancel</b-button>
    </div>
</form>`
</script>
