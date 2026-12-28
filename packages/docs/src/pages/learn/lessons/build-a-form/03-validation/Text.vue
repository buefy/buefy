<template>
    <div class="content">
        <p>
            Click in the email field, then press <kbd>Tab</kbd> without typing anything. The form
            accepts that, but a newsletter can't be sent without an address.
        </p>
        <p>
            Browsers can check a field themselves. You say what is allowed with ordinary HTML
            attributes, and Buefy asks the browser for the result when someone leaves the field. If
            something is wrong, <code>BField</code> turns red and shows a message.
        </p>

        <h2>Your task</h2>
        <p>Make the email required, and show a helpful message when it is wrong.</p>
        <ol>
            <li>
                <p>
                    Change the label to <code>Email (required)</code>. People should know before
                    they make the mistake, not after.
                </p>
            </li>
            <li>
                <p>Add these three attributes to the email's <code>&lt;b-input&gt;</code>:</p>
                <CodeView :code="rulesCode" expanded />
                <p>
                    <code>type="email"</code> accepts only email addresses, and
                    <code>required</code> refuses an empty field. The third line is what the form
                    says in both cases, in place of the browser's own words. Try it now: click in
                    the email field, then press <kbd>Tab</kbd>.
                </p>
            </li>
            <li>
                <p>
                    You can see the message, but a screen reader can't tell that it belongs to the
                    field. For that the message needs an <code>id</code>. Put this inside the
                    <code>&lt;b-field&gt;</code>, below the input:
                </p>
                <CodeView :code="messageCode" expanded />
                <p>
                    This is a slot: a place in a component that you fill yourself. Buefy gives you
                    the current messages as a list. <code>role="status"</code> asks screen readers
                    to read a new message aloud.
                </p>
            </li>
            <li>
                <p>
                    Point from the input to the message: add
                    <code>aria-describedby="email-message"</code>. Nothing changes on the screen.
                    Someone who listens to the page now hears the message together with the field.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                The label says “Email (required)”. Click in the empty email field and press
                <kbd>Tab</kbd>. The field turns red and your message appears below it.
            </LearnCheck>
            <LearnCheck
                >Type <code>kofi@example.com</code> in it. The message and the red go
                away.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the empty field doesn't turn red, look for <code>required</code>. It belongs on
                the <code>&lt;b-input&gt;</code>, not on the <code>&lt;b-field&gt;</code>.
            </p>
            <p>
                <code>&lt;b-input&gt;</code> and <code>&lt;template&gt;</code> sit next to each
                other, inside the same <code>&lt;b-field&gt;</code>:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>

        <p>
            Some rules the browser can't check, such as “this address is subscribed already”. For
            those you set the field yourself: <code>type="is-danger"</code> on the
            <code>&lt;b-field&gt;</code> makes it red, and <code>message</code> is the text below
            it. Whatever the form checks, check it again on your server, because anyone can send
            data without using your form.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const rulesCode = `type="email"
required
validation-message="Enter an address like kofi@example.com."`

const messageCode = `<template #message="{ messages }">
    <span id="email-message" role="status">
        {{ messages[0] }}
    </span>
</template>`

const hintCode = `<b-field label="Email (required)" label-for="email">
    <b-input id="email" ... aria-describedby="email-message" />
    <template #message="{ messages }">...</template>
</b-field>`
</script>
