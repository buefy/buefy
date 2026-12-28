<template>
    <div class="content">
        <p>
            Type <code>noor</code> as the name and <code>noor@example.com</code> as the email, then
            press “Save”. The page says “Saved.” But in this app, somebody else is called “noor”
            already.
        </p>
        <p>
            The browser can check an address. It can't know which names are taken. Only your own
            code can find that out. So <code>TextField</code> needs a way to show your error, and a
            line of help while there is none.
        </p>

        <h2>Your task</h2>
        <p>Give <code>TextField</code> a prop <code>error</code> and a slot <code>help</code>.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/TextField.vue</code>. In <code>defineProps</code>, add
                    <code>error?: string</code> below <code>modelValue</code>.
                </p>
            </li>
            <li>
                <p>
                    In <code>src/components/TextField.vue</code>, add these to the
                    <code>&lt;b-field&gt;</code>:
                </p>
                <CodeView :code="errorCode" expanded />
                <p>
                    Buefy links the message to the input. A screen reader reads it together with the
                    field, but not at the moment it appears.
                </p>
            </li>
            <li>
                <p>
                    In <code>src/components/TextField.vue</code>, put this below the
                    <code>&lt;b-input&gt;</code>:
                </p>
                <CodeView :code="messageCode" expanded />
                <p>
                    <code>messages</code> holds your error or, if there is none, what the browser
                    found. If that is empty too, your slot <code>help</code> shows. After your error
                    is gone, one from the browser comes back only when people leave the field again.
                </p>
            </li>
            <li>
                <p>
                    Open <code>src/App.vue</code>. Add <code>computed</code> to the import from
                    <code>'vue'</code>, and replace the function <code>save</code> with this:
                </p>
                <CodeView :code="saveCode" lang="typescript" expanded />
                <p>
                    <code>required</code> stops the form by itself. Your error doesn't, so
                    <code>save</code> looks at it first. The text it sets is in a
                    <code>role="status"</code>, and a screen reader says it at once.
                </p>
            </li>
            <li>
                <p>In <code>src/App.vue</code>, replace the name's field with this:</p>
                <CodeView :code="nameCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>Below the name you see “Shown on your profile.”</LearnCheck>
            <LearnCheck
                >Type <code>noor</code> as the name. The field turns red and says “This name is
                taken.” Add a letter, and the help is back.</LearnCheck
            >
            <LearnCheck
                >Fill in an email address, make the name <code>noor</code> again and press
                <kbd>Enter</kbd>. “Not saved. Please check the name.” appears.</LearnCheck
            >
            <LearnCheck
                >Empty the email and press <kbd>Tab</kbd> in it. The browser's message still
                works.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the name is red but has no text, look at the <code>&lt;b-field&gt;</code>. It
                needs <code>:message="error"</code>. If every field says “error”, only the colon is
                missing.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const errorCode = `:type="error ? 'is-danger' : ''"
:message="error"`

const messageCode = `<template #message="{ messages }">
    <template v-if="messages[0]">
        {{ messages[0] }}
    </template>
    <slot v-else name="help" />
</template>`

const saveCode = `const nameError = computed(() =>
    form.name === 'noor' ? 'This name is taken.' : '',
)

function save() {
    if (nameError.value) {
        message.value = 'Not saved. Please check the name.'
        return
    }
    // Your request to the server goes here
    message.value = 'Saved.'
}`

const nameCode = `<TextField
    v-model="form.name"
    label="Name"
    autocomplete="name"
    :error="nameError">
    <template #help>Shown on your profile.</template>
</TextField>`
</script>
