<template>
    <div class="content">
        <p>
            Click “Send feedback” and wait for the spinner to stop. Did it work? The page doesn't
            say.
        </p>
        <p>
            A thank-you message has a title and a text with a number in it. That's too much for a
            prop, so components also have <a href="https://vuejs.org/tutorial/#step-14">slots</a>:
            places that you fill with text, HTML or other components. The words between
            <code>&lt;b-button&gt;</code> and <code>&lt;/b-button&gt;</code> are in one already, the
            default slot. Other slots have a name.
        </p>

        <h2>Your task</h2>
        <p>Say thank you, and mark the comment as optional.</p>
        <ol>
            <li>
                <p>
                    Add <code>BMessage</code> to the import from <code>'buefy'</code>. Then replace
                    the function <code>send</code> with this:
                </p>
                <CodeView :code="sendCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Add <code>isSent.value = false</code> at the end of <code>startOver</code>.</p>
            </li>
            <li>
                <p>Add this below the <code>&lt;/div&gt;</code> of the buttons:</p>
                <CodeView :code="messageCode" expanded />
                <p>
                    <a href="https://vuejs.org/tutorial/#step-6"><code>v-if</code></a> shows the
                    message only while <code>isSent</code> is true. People who can't see the page
                    don't notice that something appears. Because of <code>role="status"</code>,
                    their screen reader reads it aloud.
                </p>
            </li>
            <li>
                <p>
                    Open <router-link to="/documentation/message">Message</router-link> and look for
                    the slot of its top line under “API”, “Slots”. A slot with a name is filled like
                    this:
                </p>
                <CodeView :code="namedCode" expanded />
                <p>
                    Put this inside <code>&lt;b-message&gt;</code>, above “You gave”, with the
                    slot's name in place of <code>name</code> and “Thank you!” in place of
                    <code>…</code>.
                </p>
            </li>
            <li>
                <p>
                    In the comment's field, remove <code>label="Comment"</code>. Fill the slot
                    <code>label</code> above the input:
                </p>
                <CodeView :code="labelCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Choose four stars and click “Send feedback”. After the spinner, a green message says
                “Thank you!” and “You gave 4 of 5 stars.” Choose another star, and the message
                changes too.
            </LearnCheck>
            <LearnCheck>
                The label of the comment has a gray tag. Click “Comment”: the cursor moves into the
                field.
            </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until “Start over” has the focus, then <kbd>Enter</kbd>. The
                message goes away.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>The slot is <code>header</code>. Put this inside the message, as its first line:</p>
            <CodeView :code="headerCode" expanded />
            <ul>
                <li>“Thank you!” doesn't appear: the name after <code>#</code> is wrong.</li>
                <li>
                    “Codegen node is missing”: the whole line is below
                    <code>&lt;/b-message&gt;</code>.
                </li>
                <li>
                    An error about “isSent” and “initialization”:
                    <code>isSent.value = false</code> is below the <code>}</code> of
                    <code>startOver</code>, not above it.
                </li>
            </ul>
        </details>

        <p>The form has all its parts now. The next lesson puts them in a card.</p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const sendCode = `const isSent = ref(false)

function send() {
    if (isSending.value) return

    isSending.value = true
    isSent.value = false
    // Your request to the server goes here.
    // This only waits two seconds.
    setTimeout(() => {
        isSending.value = false
        isSent.value = true
    }, 2000)
}`

const messageCode = `<div class="mt-5" role="status">
    <b-message
        v-if="isSent"
        type="is-success"
        :closable="false">
        You gave {{ stars }} of 5 stars.
    </b-message>
</div>`

const namedCode = `<template #name>…</template>`

const labelCode = `<template #label>
    Comment <b-tag>optional</b-tag>
</template>`

const headerCode = `<template #header>Thank you!</template>`
</script>
