<template>
    <div class="content">
        <p>
            Find <code>type</code> and <code>icon-left</code> in the code. They're props, the
            settings of a component, and you write them like attributes in HTML. Both hold a fixed
            text. A prop can also be on or off, or follow a value in your script, and that's what a
            button needs to show that it's busy.
        </p>

        <h2>Your task</h2>
        <p>Add a second button, and let both show when the feedback is being sent.</p>
        <ol>
            <li>
                <p>Add this below the first button:</p>
                <CodeView :code="secondCode" expanded />
                <p>The <code>&lt;div&gt;</code> around both makes the space between them.</p>
            </li>
            <li>
                <p>
                    Open <router-link to="/documentation/button">Button</router-link> and go to
                    “API” at the end of the page. “Properties” lists all props. Find the one for a
                    rounded style, and add its name to “Send feedback”. This prop is on or off, so
                    the name alone is enough.
                </p>
            </li>
            <li>
                <p>Replace the import in the script with this:</p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
                <p>
                    <code>ref</code> comes from Vue. It holds a value that changes, and the page
                    changes with it.
                </p>
            </li>
            <li>
                <p>
                    Add <code>:loading="isSending"</code> to “Send feedback”. Because of
                    <a href="https://vuejs.org/tutorial/#step-3">the colon</a>, the prop gets the
                    value of <code>isSending</code>. Without the colon, the prop would get the word
                    “isSending”.
                </p>
                <p>
                    Screen readers don't mention the spinner.
                    <router-link :to="{ name: 'learn/build-a-form/submit-and-loading' }"
                        >A button that shows it is busy</router-link
                    >
                    adds a text for that.
                </p>
            </li>
            <li>
                <p>
                    Add <code>:disabled="isSending"</code> to “Start over”. You won't find
                    <code>disabled</code> in the list of props. It belongs to HTML, and
                    <code>BButton</code> passes such attributes on to the real button.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> “Send feedback” has round ends, and “Start over” doesn't. </LearnCheck>
            <LearnCheck>
                In the code, change <code>ref(false)</code> to <code>ref(true)</code>. “Send
                feedback” shows a spinner, and “Start over” turns pale.
            </LearnCheck>
            <LearnCheck>
                Click next to the buttons, then press <kbd>Tab</kbd> twice. “Start over” never gets
                the focus.
            </LearnCheck>
            <LearnCheck>
                Change the code back to <code>ref(false)</code>. “Start over” has its full color
                again, and <kbd>Tab</kbd> reaches it.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If “Start over” stays pale, the colon before <code>disabled</code> is missing. The
                message “ref is not defined” means that the import from <code>'vue'</code> is
                missing.
            </p>
            <p>The prop is <code>rounded</code>. At the end, the first button is:</p>
            <CodeView :code="solutionCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const secondCode = `<b-button>Start over</b-button>`

const scriptCode = `import { ref } from 'vue'
import { BButton } from 'buefy'

const isSending = ref(false)`

const solutionCode = `<b-button
    type="is-primary"
    icon-left="send"
    rounded
    :loading="isSending">
    Send feedback
</b-button>`
</script>
