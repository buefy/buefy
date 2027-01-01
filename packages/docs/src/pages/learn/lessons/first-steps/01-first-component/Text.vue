<template>
    <div class="content">
        <p>
            Look at the result: a question, and a gray button that does nothing yet. At the end of
            this track it's a feedback card with stars, a comment and a thank-you message. You need
            to know some HTML and JavaScript, but you don't need to know Vue.
        </p>
        <p>
            The button is plain HTML so far. A component is a tag of your own that brings its look
            and its behavior with it, and Buefy is a collection of them.
        </p>

        <h2>Your task</h2>
        <p>
            Replace the plain button with Buefy's. The code has two parts: the script at the top is
            JavaScript, and the template below it is the HTML of the page.
        </p>
        <ol>
            <li>
                <p>Replace the line that starts with <code>//</code> with this:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>
                    Now your file knows Buefy's button, <code>BButton</code>. Use it: replace the
                    <code>&lt;button&gt;</code> with this:
                </p>
                <CodeView :code="buttonCode" expanded />
                <p>
                    In a template you write <code>BButton</code> as <code>&lt;b-button&gt;</code>.
                    It looks the same as before, and in the page it's still a real
                    <code>&lt;button&gt;</code>. So it works with the keyboard, and with screen
                    readers, the programs that read a page aloud.
                </p>
            </li>
            <li>
                <p>
                    Add <code>type="is-primary"</code> after <code>&lt;b-button</code>, with a space
                    before it. The button gets the main color. <code>is-primary</code> is a class
                    from Bulma, the collection of CSS classes behind Buefy's look.
                </p>
            </li>
            <li>
                <p>Add <code>icon-left="send"</code> after that. The button gets an icon.</p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck> The button has a color, and a paper plane before its text. </LearnCheck>
            <LearnCheck>
                Click next to the button in the result, then press <kbd>Tab</kbd>. A line around the
                button shows that it has the focus.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the result says “Last version that worked”, the code has a mistake, often a
                missing <code>"</code>. The whole button is:
            </p>
            <CodeView :code="solutionCode" expanded />
        </details>

        <h2>Where Buefy is switched on</h2>
        <p>
            Open <code>src/main.ts</code> from the file name above the code.
            <code>.use(Buefy)</code> switches Buefy on, and
            <code>import 'buefy/dist/css/buefy.css'</code> brings its look.
            <code>.use(Buefy)</code> also makes every component known, so nothing here complains
            about a forgotten import. Write the import anyway, because a project without
            <code>.use(Buefy)</code> needs it.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { BButton } from 'buefy'`

const buttonCode = `<b-button>Send feedback</b-button>`

const solutionCode = `<b-button type="is-primary" icon-left="send">
    Send feedback
</b-button>`
</script>
