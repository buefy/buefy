<template>
    <div class="content">
        <p>
            Count the fields. The form asks for eight things now, and on a phone nobody sees its
            end. In three steps, people see two or three fields at a time, and what they typed stays
            when they go back.
        </p>

        <h2>Your task</h2>
        <p>Put the fields into three steps, with buttons to go back and on.</p>
        <ol>
            <li>
                <p>
                    Import <code>watch</code> from <code>'vue'</code>, and <code>BButton</code>,
                    <code>BStepItem</code> and <code>BSteps</code> from <code>'buefy'</code>. Then
                    add this at the end of the script:
                </p>
                <CodeView :code="stepCode" lang="typescript" expanded />
                <p>
                    <code>step</code> is the number of the open step, from 0. When it changes, the
                    focus moves to a heading, which you add now. <code>flush: 'post'</code> makes it
                    wait for the new text.
                </p>
            </li>
            <li>
                <p>
                    Inside the <code>&lt;form&gt;</code>, put the heading and the steps around the
                    fields. The comments say which fields go where:
                </p>
                <CodeView :code="stepsCode" expanded />
                <p>
                    Screen readers read what gets the focus, here the number and the name of the
                    step. With <code>tabindex="-1"</code>, code can focus the heading, and
                    <kbd>Tab</kbd> skips it.
                </p>
                <p>
                    On a phone, <code>mobile-mode="compact"</code> keeps all three numbers at the
                    top. Without it, only the open step is there.
                </p>
            </li>
            <li>
                <p>
                    Two arrows appeared below the fields. They are easy to miss, and have no name
                    for screen readers. Replace them with your own buttons. Put this above
                    <code>&lt;/b-steps&gt;</code>:
                </p>
                <CodeView :code="navigationCode" expanded />
                <p>
                    The slot gives you the action of each button, and says when the button is
                    disabled.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click “Next” twice. The heading says “Step 2 of 3: Details” and then “Step 3 of 3:
                Extras”, where “Next” turns pale.
            </LearnCheck>
            <LearnCheck>
                Type your name in the second step and click “Back”, then “Next”. The name is still
                there.
            </LearnCheck>
            <LearnCheck>
                Go to the third step. Click next to the title and press <kbd>Tab</kbd> until the 1
                at the top has the focus, then <kbd>Enter</kbd>. The first step opens, and its
                heading has the focus. Do it again in a narrow window.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the code has an error, look at the ends of the steps. Between two of them it
                looks like this:
            </p>
            <CodeView :code="hintCode" expanded />
            <p>
                If a screen reader says the step you came from, <code>{ flush: 'post' }</code> is
                missing.
            </p>
        </details>

        <p>
            People can go back to a step by its number, but not ahead; <code>clickable</code> on a
            step changes that. “Next” still lets them pass with empty fields, and the last lesson
            stops that.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const stepCode = `const stepNames = ['Ticket', 'Details', 'Extras']
const step = ref(0)
const heading = ref<HTMLElement>()

function focusHeading() {
    heading.value?.focus()
}
watch(step, focusHeading, { flush: 'post' })`

const stepsCode = `<h2 ref="heading" class="subtitle" tabindex="-1">
    Step {{ step + 1 }} of 3: {{ stepNames[step] }}
</h2>
<b-steps v-model="step" mobile-mode="compact">
    <b-step-item step="1" label="Ticket">
        <!-- ticket, seats and day -->
    </b-step-item>
    <b-step-item step="2" label="Details">
        <!-- name, email, switch and plate -->
    </b-step-item>
    <b-step-item step="3" label="Extras">
        <!-- food, photo and its tag -->
    </b-step-item>
</b-steps>`

const navigationCode = `<template #navigation="{ previous, next }">
    <div class="buttons">
        <b-button
            :disabled="previous.disabled"
            @click="previous.action">
            Back
        </b-button>
        <b-button
            type="is-primary"
            :disabled="next.disabled"
            @click="next.action">
            Next
        </b-button>
    </div>
</template>`

const hintCode = `    </b-field>
</b-step-item>
<b-step-item step="2" label="Details">
    <b-field label="Name (required)">`
</script>
