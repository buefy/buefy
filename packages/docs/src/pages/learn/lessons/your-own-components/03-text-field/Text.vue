<template>
    <div class="content">
        <p>
            Open <code>src/App.vue</code> and look at the form. Each field takes two components,
            <code>BField</code> for the label and <code>BInput</code> to type in, and they always
            come together. So make them one.
        </p>
        <p>
            Yours has to work with <code>v-model</code>, and that's two things: the value goes in as
            the prop <code>modelValue</code>, and each change comes out as the event
            <code>update:modelValue</code>.
        </p>

        <h2>Your task</h2>
        <p>Build <code>TextField</code> and use it for both fields.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/TextField.vue</code> and replace the comment in the
                    script with this:
                </p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
                <p>
                    <code>emit</code> sends the event to the component that uses yours. From Vue 3.4
                    on, <code>defineModel()</code> does the prop and the event in one line. This way
                    works in every Vue that Buefy supports.
                </p>
            </li>
            <li>
                <p>
                    In the template of <code>src/components/TextField.vue</code>, replace the
                    comment with this:
                </p>
                <CodeView :code="fieldCode" expanded />
                <p>
                    <code>$event</code> is what came with the event, here the new text.
                    <code>String()</code> is there because a <code>BInput</code> can also send
                    numbers. <code>BField</code> still links its label to the input, so a screen
                    reader says “Name” when the field gets the focus.
                </p>
            </li>
            <li>
                <p>Open <code>src/App.vue</code> and add this below the import of the button:</p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    In <code>src/App.vue</code>, replace the name's <code>&lt;b-field&gt;</code>,
                    and all that is in it, with this:
                </p>
                <CodeView :code="nameCode" expanded />
            </li>
            <li>
                <p>
                    Do the same for the email in <code>src/App.vue</code>. Keep all the attributes
                    that its input has.
                </p>
                <p>
                    Then delete the import from <code>'buefy'</code>. The page needs nothing from it
                    now.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Name” has the focus, and type in both fields. The text
                appears under “Form data”.</LearnCheck
            >
            <LearnCheck>Press “Clear”. Both fields are empty again.</LearnCheck>
            <LearnCheck>Click a label. The cursor moves into its field.</LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Typing changes nothing, and there is no error? Look for a small “v” in
                <code>update:modelValue</code>. An error about a “proxy” means
                <code>v-model="modelValue"</code> on the <code>&lt;b-input&gt;</code>: a prop can't
                be changed from inside. The email looks like this afterwards:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <p>
            Did you notice what got lost? The email has no placeholder, and “Save” works without an
            address. The attributes are still in <code>App.vue</code>, but they don't reach the
            input. The next lesson repairs that.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const scriptCode = `import { BField, BInput } from 'buefy'

defineProps<{
    label: string
    modelValue: string
}>()

const emit = defineEmits<{
    (event: 'update:modelValue', value: string): void
}>()`

const fieldCode = `<b-field :label="label">
    <b-input
        :model-value="modelValue"
        @update:model-value="
            emit('update:modelValue', String($event))
        " />
</b-field>`

const importCode = `import TextField from './components/TextField.vue'`

const nameCode = `<TextField
    v-model="form.name"
    label="Name"
    autocomplete="name" />`

const hintCode = `<TextField
    v-model="form.email"
    label="Email (required)"
    type="email"
    autocomplete="email"
    placeholder="you@example.com"
    required />`
</script>
