<template>
    <div class="content">
        <p>
            The card needs stars, a switch and a place to type. Each of them shows a value, like a
            prop, and reports the new one, like an event. <code>v-model</code> does both.
        </p>

        <h2>Your task</h2>
        <p>Add stars, a switch and a comment, and keep the answers in the script.</p>
        <ol>
            <li>
                <p>
                    Add <code>BField</code>, <code>BInput</code>, <code>BRate</code> and
                    <code>BSwitch</code> to the import from <code>'buefy'</code>.
                </p>
            </li>
            <li>
                <p>Replace the function <code>startOver</code> with this:</p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Add the controls below the title:</p>
                <CodeView :code="controlsCode" expanded />
                <p>
                    Stars have no text, so <code>aria-label</code> gives them a name for screen
                    readers.
                </p>
            </li>
            <li>
                <p>
                    To see the values, add this below the <code>&lt;/div&gt;</code> of the buttons:
                </p>
                <CodeView :code="dataCode" expanded />
                <p>
                    Choose a star: <code>stars</code> changes. Then use the switch and type a
                    comment. The data stays the same, because these two have no
                    <code>v-model</code> yet.
                </p>
            </li>
            <li>
                <p>
                    Give both a <code>v-model</code> too, for <code>withName</code> and
                    <code>comment</code>.
                </p>
                <p>
                    It's
                    <a href="https://vuejs.org/tutorial/#step-5">short for a prop and an event</a>,
                    <code>:model-value</code> and <code>@update:model-value</code>, and all of
                    Buefy's form controls have it.
                </p>
            </li>
            <li>
                <p>
                    One prop of <router-link to="/documentation/rate">Rate</router-link> displays
                    the value next to the stars. Find it on that page and add it.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click the third star. A 3 appears next to the stars and under “Feedback data”.
            </LearnCheck>
            <LearnCheck>
                Type in the comment. The text appears under “Feedback data”, and a counter below the
                field shows how long it is.
            </LearnCheck>
            <LearnCheck>
                Click next to the title, press <kbd>Tab</kbd> until the stars have the focus, then
                press an arrow key. The number changes. Press <kbd>Tab</kbd> again and then
                <kbd>Space</kbd>: <code>withName</code> changes to <code>true</code>.
            </LearnCheck>
            <LearnCheck> Click “Start over”. All three controls are empty again. </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>The prop is <code>show-score</code>. The switch and the input are:</p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const scriptCode = `const stars = ref(0)
const withName = ref(false)
const comment = ref('')

function startOver() {
    topics.value = allTopics
    stars.value = 0
    withName.value = false
    comment.value = ''
}`

const controlsCode = `<b-field>
    <b-rate
        v-model="stars"
        aria-label="Stars" />
</b-field>
<b-field>
    <b-switch>Add my name</b-switch>
</b-field>
<b-field label="Comment">
    <b-input
        type="textarea"
        maxlength="200" />
</b-field>`

const dataCode = `<h2 class="subtitle mt-5">
    Feedback data
</h2>
<pre>{{
    { stars, withName, comment, topics }
}}</pre>`

const hintCode = `<b-switch v-model="withName">
    Add my name
</b-switch>
...
<b-input
    v-model="comment"
    type="textarea"
    maxlength="200" />`
</script>
