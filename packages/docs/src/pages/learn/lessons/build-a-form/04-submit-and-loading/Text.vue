<template>
    <div class="content">
        <p>
            Fill in the form and press <kbd>Enter</kbd>. Nothing happens, because there is nothing
            to send it with: no button, and no <code>&lt;form&gt;</code> around the fields. Sending
            also takes a moment, and for that moment the button should show that it is busy.
        </p>

        <h2>Your task</h2>
        <p>Send the form with a button that shows a spinner while it is busy.</p>
        <ol>
            <li>
                <p>
                    Import <code>ref</code> from <code>'vue'</code> and <code>BButton</code> from
                    <code>'buefy'</code>.
                </p>
            </li>
            <li>
                <p>Add this at the end of the script:</p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
                <p>This track has no server, so the function waits two seconds instead.</p>
            </li>
            <li>
                <p>
                    Put a <code>&lt;form&gt;</code> around all the fields, from the name to the
                    checkbox:
                </p>
                <CodeView :code="formCode" expanded />
                <p>
                    <code>@submit</code> calls your function. A browser that sends a form loads the
                    page again, and <code>.prevent</code> stops it from doing that.
                </p>
            </li>
            <li>
                <p>Add the button inside the form, below the checkbox:</p>
                <CodeView :code="buttonCode" expanded />
                <p>
                    <code>native-type="submit"</code> makes it the button that sends the form.
                    Without it, a Buefy button in a form does nothing.
                    <code>type="is-primary"</code> is its color.
                </p>
            </li>
            <li>
                <p>
                    Show a spinner while the form is on its way: give the button
                    <code>:loading="isSending"</code>. A loading button ignores the mouse but not
                    the keyboard. That is why <code>subscribe</code> has its first line: without it,
                    a second <kbd>Enter</kbd> would send the form twice.
                </p>
            </li>
            <li>
                <p>
                    Say it in words too, below the button, for everyone who can't see the spinner:
                </p>
                <CodeView :code="statusCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Leave the email empty and press the button. The cursor jumps to the email field, the
                browser shows its message, and the button shows no spinner.
            </LearnCheck>
            <LearnCheck>
                Fill in an address and press <kbd>Enter</kbd> in the field. The button shows a
                spinner for two seconds, with “Sending…” below it.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>If nothing happens when you press the button, check three things:</p>
            <ul>
                <li>The button is between <code>&lt;form&gt;</code> and its closing tag.</li>
                <li>It has <code>native-type="submit"</code>.</li>
                <li>The email is filled in.</li>
            </ul>
            <p>
                If the spinner is missing, look for the colon in <code>:loading</code>. It tells Vue
                that <code>isSending</code> is a variable and not a text.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const scriptCode = `const isSending = ref(false)

async function subscribe() {
    if (isSending.value) return

    isSending.value = true
    // Your request to the server goes here. This only waits two seconds.
    await new Promise((resolve) => setTimeout(resolve, 2000))
    isSending.value = false
}`

const formCode = `<form @submit.prevent="subscribe">
    <!-- the fields -->
</form>`

const buttonCode = `<b-button
    native-type="submit"
    type="is-primary">
    Subscribe
</b-button>`

const statusCode = `<p role="status">{{ isSending ? 'Sending…' : '' }}</p>`
</script>
