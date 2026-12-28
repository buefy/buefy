<template>
    <div class="content">
        <p>
            Fill in an address and press “Subscribe”. The spinner stops after two seconds, and
            nothing tells you whether you are subscribed.
        </p>
        <p>
            Success is shown in a toast: a short message that appears over the page and leaves by
            itself. You open it from your code, so it isn't in your template. A failure is shown in
            the page, where it stays until the next try.
        </p>

        <h2>Your task</h2>
        <p>Show a green toast when the form has been sent, and a red text when that failed.</p>
        <ol>
            <li>
                <p>
                    Add <code>useToast</code> to the import from <code>'buefy'</code>. The small
                    first letter says that it is a function and not a component.
                </p>
            </li>
            <li>
                <p>Add this above the <code>subscribe</code> function:</p>
                <CodeView :code="setupCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Replace <code>subscribe</code> with this:</p>
                <CodeView :code="subscribeCode" lang="typescript" expanded />
                <p>
                    If anything goes wrong between <code>try</code> and <code>catch</code>, the rest
                    of that part is skipped and the code after <code>catch</code> runs. So the toast
                    opens only when sending worked. <code>fetch</code> doesn't treat an error from
                    the server as a failure, which is why the comment tells you to check
                    <code>response.ok</code> yourself.
                </p>
                <p>
                    A toast stays for two seconds unless you say otherwise. That is too short for
                    people who read slowly. <code>duration</code> makes it five. Screen readers read
                    the toast aloud when it opens.
                </p>
                <p>
                    Buefy shows a <code>message</code> that is a string as HTML. Text that people
                    typed, such as <code>form.name</code>, could run code in your page that way. Put
                    the string in an array, and it stays text: <code>message: [text]</code>.
                </p>
            </li>
            <li>
                <p>Show the failure below “Sending…”, inside the form:</p>
                <CodeView :code="failedCode" expanded />
                <p><code>role="alert"</code> makes screen readers read this one aloud as well.</p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Fill in an email address and press the button. After the spinner, a green message
                appears at the top.
            </LearnCheck>
            <LearnCheck>Wait five seconds. The message goes away by itself.</LearnCheck>
            <LearnCheck>
                In the code, add <code>throw new Error()</code> below the line with
                <code>await</code>, as if the server failed. Fill in an address and press
                <kbd>Enter</kbd>. After the spinner, the red text appears and no toast. Then remove
                the line.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the spinner never stops, look at the last line of <code>subscribe</code>. It
                belongs below the closing brace of <code>catch</code>.
            </p>
        </details>

        <p>
            Your form is done. It checks the address, shows that it is sending, says how that went,
            and works with only a keyboard. To use it in your own app,
            <router-link to="/documentation/start">install Buefy</router-link> and copy the code.
            <code>src/main.ts</code> shows how Buefy is switched on: <code>.use(Buefy)</code> and
            the two CSS imports, one for Buefy and one for the icons. You open it from the file name
            above the code.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const setupCode = `const hasFailed = ref(false)
const toast = useToast()`

const subscribeCode = `async function subscribe() {
    if (isSending.value) return

    isSending.value = true
    hasFailed.value = false
    try {
        // Your request to the server goes here. After \`fetch\`, also add:
        // if (!response.ok) throw new Error()
        // This only waits two seconds.
        await new Promise((resolve) => setTimeout(resolve, 2000))
        toast.open({
            message: 'You are subscribed to the newsletter.',
            type: 'is-success',
            duration: 5000,
        })
    } catch {
        hasFailed.value = true
    }
    isSending.value = false
}`

const failedCode = `<p v-if="hasFailed" class="has-text-danger-on-scheme" role="alert">
    That didn't work. Please try again.
</p>`
</script>
