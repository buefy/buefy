<template>
    <div class="content">
        <p>
            Type a name into the first box. It appears under “Form data”, so the form works. It's a
            sign-up form for a newsletter, and it is plain HTML. During this track it gets Buefy's
            look, two more questions, a check of the address, and a button that sends it.
        </p>
        <p>
            The look comes first, and two components bring it. <code>BInput</code> is the box to
            type in. <code>BField</code> goes around it and shows the label, and later the error
            message too.
        </p>

        <h2>Your task</h2>
        <p>Replace both plain fields with Buefy's components.</p>
        <ol>
            <li>
                <p>Import the components below the first import:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
                <p>
                    The form would work without this line, because <code>src/main.ts</code>
                    registers all of Buefy. With it you see where a component comes from, your
                    editor knows its props, and the code still works in an app that doesn't register
                    everything.
                </p>
            </li>
            <li>
                <p>Replace the name's <code>&lt;div&gt;</code>, and everything in it, with this:</p>
                <CodeView :code="nameCode" expanded />
                <p>
                    <code>label-for</code> and <code>id</code> hold the same word. That ties the
                    label to the box: a click on the label puts the cursor in the box, and a screen
                    reader, which reads the page aloud, says “Name” when the box gets the focus.
                    <code>autocomplete</code> lets the browser offer a name it already knows.
                </p>
                <p>
                    In a template, <code>&lt;b-field&gt;</code> and <code>&lt;BField&gt;</code> are
                    the same component. Buefy's docs write the first.
                </p>
            </li>
            <li>
                <p>
                    Do the same for the email. Here <code>autocomplete</code> is
                    <code>email</code> too.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Both fields are as wide as the result and have a bold label above them.</LearnCheck
            >
            <LearnCheck>Click a label. The cursor moves into its field.</LearnCheck>
            <LearnCheck>Type in both fields. The text appears under “Form data”.</LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If a click on “Email” doesn't move the cursor, compare <code>label-for</code> and
                <code>id</code>. Both must say <code>email</code>.
            </p>
            <p>
                The email field is the name field with five things changed: <code>label</code>,
                <code>label-for</code>, <code>id</code>, <code>v-model</code> and
                <code>autocomplete</code>. The last one becomes <code>email</code>.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { BField, BInput } from 'buefy'`

const nameCode = `<b-field label="Name" label-for="name">
    <b-input id="name" v-model="form.name" autocomplete="name" />
</b-field>`
</script>
