<template>
    <div class="content">
        <p>
            Click “Next” twice without filling in anything. You're at the last step of a booking
            without a day or a name. “Next” should check the open step first, so that people see a
            mistake where they made it.
        </p>

        <h2>Your task</h2>
        <p>Check the fields from your code, and lead people to the first mistake.</p>
        <ol>
            <li>
                <p>Add this at the end of the script:</p>
                <CodeView :code="controlsCode" lang="typescript" expanded />
                <p>
                    <code>findMistake</code> asks each control of the open step to check itself,
                    which also turns it red, and returns the first one that is wrong.
                </p>
            </li>
            <li>
                <p>
                    Connect the four controls to their fields, and make the fields required. Add
                    <code>required</code> to all four, <code>ref="seatsControl"</code> to the
                    <code>&lt;b-numberinput&gt;</code>, <code>ref="dayControl"</code> to the
                    <code>&lt;b-datepicker&gt;</code>, and <code>ref="nameControl"</code> and
                    <code>ref="emailControl"</code> to the <code>&lt;b-input&gt;</code> of the name
                    and of the email.
                </p>
            </li>
            <li>
                <p>
                    Add <code>useToast</code> to the import from <code>'buefy'</code>, and this at
                    the end of the script:
                </p>
                <CodeView :code="nextCode" lang="typescript" expanded />
                <p>
                    <code>next</code> moves the focus to the mistake, and a screen reader reads that
                    field with its message.
                </p>
            </li>
            <li>
                <p>
                    Let the form call <code>next</code>. Replace everything from
                    <code>&lt;form @submit.prevent&gt;</code> to the end of the
                    <code>&lt;b-steps …&gt;</code> tag with this:
                </p>
                <CodeView :code="formCode" expanded />
                <p>
                    Without <code>novalidate</code>, the browser would check all three steps at
                    once, even the hidden fields. <code>inert</code> turns off everything in the
                    steps, so nobody changes a booking that is on its way.
                    <code>|| undefined</code> is for apps that render on a server with Vue 3.2.
                    There, <code>false</code> would become <code>inert="false"</code>, and browsers
                    read that as on.
                </p>
            </li>
            <li>
                <p>
                    Replace the <code>&lt;template&gt;</code> in <code>&lt;b-steps&gt;</code> with
                    this:
                </p>
                <CodeView :code="navigationCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click “Next” while the day is empty. The step stays open, and the day is red and has
                the cursor. With the keyboard, the calendar opens too, and <kbd>Esc</kbd> closes it.
                Then empty the seats and click “Next”: they turn red too.
            </LearnCheck>
            <LearnCheck>
                Choose a day and click “Next”. In the second step, click into the name and press
                <kbd>Enter</kbd>: it turns red. Fill it in and press <kbd>Enter</kbd> again. The
                cursor moves to the email.
            </LearnCheck>
            <LearnCheck>
                Fill in the email and press <kbd>Enter</kbd>. The heading “Step 3 of 3: Extras” has
                the focus.
            </LearnCheck>
            <LearnCheck>
                Click “Send booking”. While the heading says “Sending…”, “Back” does nothing. Then a
                green message appears.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Does “Next” go on although a field is empty? Then compare the names:
                <code>ref="dayControl"</code> in the template and <code>const dayControl</code> in
                the script must be the same. If “Next” does nothing at all, look for
                <code>native-type="submit"</code> on the button and
                <code>@submit.prevent="next"</code> on the form.
            </p>
        </details>

        <p>
            The booking form is complete, but it says nothing when sending fails.
            <router-link :to="{ name: 'learn/build-a-form/success-toast' }"
                >Say that it worked</router-link
            >
            shows how. Your server has to check each booking again, because not every request comes
            from this form.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const controlsCode = `interface Control {
    checkHtml5Validity(): boolean
    focus(): void
}
const seatsControl = ref<Control>()
const dayControl = ref<Control>()
const nameControl = ref<Control>()
const emailControl = ref<Control>()

function findMistake() {
    const controls = [
        [seatsControl.value, dayControl.value],
        [nameControl.value, emailControl.value],
        [],
    ]
    return controls[step.value].filter(
        (control) =>
            !control?.checkHtml5Validity() ||
            (control === dayControl.value && isPast.value),
    )[0]
}`

const nextCode = `const isSending = ref(false)
watch(isSending, focusHeading, { flush: 'post' })
const toast = useToast()

async function send() {
    isSending.value = true
    // Your request to the server goes here.
    // This only waits two seconds.
    await new Promise((resolve) => setTimeout(resolve, 2000))
    isSending.value = false
    toast.open({
        message: 'Your booking is sent.',
        type: 'is-success',
        duration: 5000,
    })
}

function next() {
    const mistake = findMistake()
    if (mistake) mistake.focus()
    else if (step.value < 2) step.value++
    else if (!isSending.value) send()
}`

const formCode = `<form novalidate @submit.prevent="next">
    <h2 ref="heading" class="subtitle" tabindex="-1">
        {{
            isSending
                ? 'Sending…'
                : \`Step \${step + 1} of 3: \${stepNames[step]}\`
        }}
    </h2>
    <b-steps
        v-model="step"
        mobile-mode="compact"
        :inert="isSending || undefined">`

const navigationCode = `<template #navigation="{ previous }">
    <div class="buttons">
        <b-button
            :disabled="previous.disabled"
            @click="previous.action">
            Back
        </b-button>
        <b-button
            type="is-primary"
            native-type="submit"
            :loading="isSending">
            {{ step === 2 ? 'Send booking' : 'Next' }}
        </b-button>
    </div>
</template>`
</script>
