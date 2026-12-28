<template>
    <div class="content">
        <p>
            Edit a title and click “Save”. The modal closes at once, as if everything had worked.
            With a real server, that would be a guess. If the request failed later, the text that
            somebody typed would be gone with the modal.
        </p>
        <p>So the modal has to stay open until the server has said yes.</p>

        <h2>Your task</h2>
        <p>Show that saving is busy, and say in the modal when it failed.</p>
        <ol>
            <li>
                <p>Below <code>isEditing</code>, add:</p>
                <CodeView :code="stateCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Replace the function <code>save</code>:</p>
                <CodeView :code="saveCode" lang="typescript" expanded />
                <p>
                    The row changes and the modal closes only if <code>sendToServer</code> threw no
                    error. Otherwise <code>catch</code> runs. The first line of
                    <code>save</code> ignores a second <kbd>Enter</kbd>, so nothing is sent twice.
                </p>
            </li>
            <li>
                <p>
                    An old error must not greet the next row. In <code>edit</code>, above
                    <code>isEditing.value = true</code>, add <code>hasFailed.value = false</code>.
                </p>
            </li>
            <li>
                <p>
                    Give the <code>&lt;b-modal&gt;</code> <code>:can-cancel="!isSaving"</code>.
                    Nobody can close it while it saves. Otherwise somebody could cancel, and the row
                    would change anyway.
                </p>
                <p>Give the <code>&lt;edit-form&gt;</code> these:</p>
                <CodeView :code="propsCode" expanded />
            </li>
            <li>
                <p>
                    Open <code>src/components/EditForm.vue</code>. Add <code>BMessage</code> to the
                    import from <code>'buefy'</code>, and replace the props:
                </p>
                <CodeView :code="formPropsCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Replace the <code>&lt;div class="buttons"&gt;</code>:</p>
                <CodeView :code="formCode" expanded />
                <p>
                    The focus stays where it was, so a screen reader needs another way to notice the
                    change. <code>role="alert"</code> makes it say the error, and
                    <code>role="status"</code> makes it say “Saving…”.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click a pencil, change the title and press <kbd>Enter</kbd>. “Save” shows a spinner
                for a second, then the row has the new title.
            </LearnCheck>
            <LearnCheck>
                Do it again. This time a red message appears in the modal, and your text is still
                there. The row has not changed.
            </LearnCheck>
            <LearnCheck> Click “Save” once more. Now it works. </LearnCheck>
            <LearnCheck>
                Save another change, and the red message is back. Click “Cancel” and then the pencil
                of another row. The modal has no red message.
            </LearnCheck>
            <LearnCheck>
                While the spinner turns, press <kbd>Esc</kbd>. The modal stays.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the spinner never stops, look at the last line of <code>save</code>. It belongs
                below the closing brace of <code>catch</code>.
            </p>
        </details>

        <p>
            The table now deletes with a way back, edits in place and admits when something went
            wrong. One gap is left: a delete can fail as well. Then bring the row back, and say why
            it is there again.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const stateCode = `const isSaving = ref(false)
const hasFailed = ref(false)`

const saveCode = `let tries = 0

// Stands in for your server. It fails every second time.
async function sendToServer() {
    await new Promise((resolve) =>
        setTimeout(resolve, 1000),
    )
    tries += 1
    if (tries % 2 === 0) {
        throw new Error('The server sent an error')
    }
}

async function save(changes: Partial<Throwback>) {
    if (isSaving.value) return

    isSaving.value = true
    hasFailed.value = false
    try {
        await sendToServer()
        records.value = records.value.map((record) =>
            record.id === edited.value?.id
                ? { ...record, ...changes }
                : record,
        )
        isEditing.value = false
    } catch {
        hasFailed.value = true
    }
    isSaving.value = false
}`

const propsCode = `:is-saving="isSaving"
:has-failed="hasFailed"`

const formPropsCode = `const props = defineProps<{
    record: Throwback
    isSaving: boolean
    hasFailed: boolean
}>()`

const formCode = `<b-message v-if="hasFailed" type="is-danger">
    <p role="alert">
        Your changes could not be saved. They are still
        here, so you can try again.
    </p>
</b-message>

<div class="buttons">
    <b-button
        native-type="submit"
        type="is-primary"
        :loading="isSaving">
        Save
    </b-button>
    <b-button
        :disabled="isSaving"
        @click="emit('cancel')">
        Cancel
    </b-button>
</div>
<p role="status">{{ isSaving ? 'Saving…' : '' }}</p>`
</script>
