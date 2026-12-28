<template>
    <div class="content">
        <p>
            Look under “Form data”. The form holds a name and an email address, and both are typed.
            The newsletter has two more questions that nobody should have to type an answer to: how
            often it should come, and whether it should include events.
        </p>
        <p>
            <code>BSelect</code> is a list to pick one option from. <code>BCheckbox</code> is a box
            to tick for yes or no.
        </p>

        <h2>Your task</h2>
        <p>Add a select and a checkbox below the email.</p>
        <ol>
            <li>
                <p>
                    Add <code>BCheckbox</code> and <code>BSelect</code> to the import from
                    <code>'buefy'</code>.
                </p>
            </li>
            <li>
                <p>
                    The form needs a place for the two answers, each with a value to start from.
                    Replace the line that starts with <code>const form</code>:
                </p>
                <CodeView :code="dataCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Add the select below the email field:</p>
                <CodeView :code="selectCode" expanded />
                <p>
                    The options are plain HTML. <code>value</code> is what your code gets, and the
                    text between the tags is what people see.
                </p>
            </li>
            <li>
                <p>
                    Below the select, add a <code>&lt;b-checkbox&gt;</code> with the text “Also tell
                    me about events”, and connect it to <code>form.events</code>. Put a
                    <code>&lt;b-field&gt;</code> around it as well, so that it gets the same space
                    as the other fields. This field has no <code>label</code>, because a checkbox
                    brings its own: the text between its tags.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >At the start, the select says “Every week” and <code>events</code> is
                <code>false</code>.</LearnCheck
            >
            <LearnCheck>
                Choose “Every month”. Under “Form data”, <code>frequency</code> changes to
                <code>"monthly"</code>.
            </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until the select has the focus, then change it with the arrow
                keys. <code>frequency</code> changes again.
            </LearnCheck>
            <LearnCheck>
                Click the text next to the checkbox. <code>events</code> changes to
                <code>true</code>.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If <code>events</code> stays <code>false</code>, the checkbox has no
                <code>v-model</code>. It needs one, like the inputs. Its text goes between the tags:
            </p>
            <CodeView :code="checkboxCode" expanded />
        </details>

        <p>The form still accepts an empty email address. The next lesson changes that.</p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const dataCode = `const form = reactive({
    name: '',
    email: '',
    frequency: 'weekly',
    events: false,
})`

const selectCode = `<b-field label="How often" label-for="frequency">
    <b-select id="frequency" v-model="form.frequency">
        <option value="weekly">Every week</option>
        <option value="monthly">Every month</option>
    </b-select>
</b-field>`

const checkboxCode = `<b-checkbox v-model="...">
    Also tell me about events
</b-checkbox>`
</script>
